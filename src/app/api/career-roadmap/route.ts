import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { resolveBranch } from "@/data/branches";
import { isGeminiConfigured } from "@/lib/gemini/client";
import {
  computeRoadmapCompletion,
  generateCareerRoadmapWithGemini,
  refineCareerRoadmapWithPrompt,
  type RoadmapFocusTrack,
  type RoadmapPhaseItem,
  type RoadmapProjectBlueprint,
  type RoadmapSkillItem,
  type RoadmapTaskCategory,
  type SkillChecklistStatus,
} from "@/lib/gemini/roadmap";
import {
  formatResumeContextForAI,
  type SavedResumeSummary,
} from "@/lib/resume/format-context";

const VALID_TRACKS = new Set<RoadmapFocusTrack>([
  "campus_placement",
  "product_swe",
  "core_engineering",
  "higher_studies",
]);

const VALID_TASK_CATEGORIES = new Set<RoadmapTaskCategory>([
  "skill",
  "project",
  "certification",
  "placement",
]);

const VALID_SKILL_STATUS = new Set<SkillChecklistStatus>([
  "todo",
  "in_progress",
  "mastered",
]);

export async function GET() {
  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.json(
      { error: "Supabase is not configured." },
      { status: 503 }
    );
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data, error } = await supabase
    .from("career_roadmaps")
    .select("*")
    .eq("user_id", user.id)
    .order("updated_at", { ascending: false })
    .limit(15);

  if (error) {
    return NextResponse.json(
      { error: "Failed to load career roadmaps." },
      { status: 500 }
    );
  }

  return NextResponse.json({ roadmaps: data ?? [] });
}

export async function POST(request: Request) {
  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.json(
      { error: "Supabase is not configured." },
      { status: 503 }
    );
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json(
      { error: "Please sign in to create and track your Career Roadmap." },
      { status: 401 }
    );
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const action = body.action;

  if (action === "generate") {
    if (!isGeminiConfigured()) {
      return NextResponse.json(
        {
          code: "GEMINI_NOT_CONFIGURED",
          error: "GEMINI_API_KEY is not configured on the server.",
        },
        { status: 503 }
      );
    }

    const rawBranch =
      typeof body.engineeringBranch === "string"
        ? body.engineeringBranch.trim()
        : "";
    if (rawBranch.length < 2 || rawBranch.length > 80) {
      return NextResponse.json(
        { error: "Please select or enter a valid engineering branch." },
        { status: 400 }
      );
    }
    const branch = resolveBranch(rawBranch);

    const generationMode =
      body.generationMode === "prompt" ? "prompt" : "structured";
    const customPrompt =
      typeof body.customPrompt === "string"
        ? body.customPrompt.trim().slice(0, 2000)
        : "";

    if (generationMode === "prompt" && customPrompt.length < 10) {
      return NextResponse.json(
        {
          error:
            "Please enter an AI roadmap prompt describing your goal, timeline, or target skills (at least 10 characters).",
        },
        { status: 400 }
      );
    }

    const targetRole =
      typeof body.targetRole === "string" && body.targetRole.trim()
        ? body.targetRole.trim().slice(0, 120)
        : branch.targetRoles[0] ?? "Graduate Engineer";

    const currentSemester = Math.max(
      1,
      Math.min(8, Math.round(Number(body.currentSemester) || 5))
    );
    const graduationYear = Math.max(
      2020,
      Math.min(2040, Math.round(Number(body.graduationYear) || 2027))
    );
    const weeklyHours = Math.max(
      3,
      Math.min(50, Math.round(Number(body.weeklyHours) || 12))
    );
    const focusTrack =
      typeof body.focusTrack === "string" &&
      VALID_TRACKS.has(body.focusTrack as RoadmapFocusTrack)
        ? (body.focusTrack as RoadmapFocusTrack)
        : "campus_placement";

    const resumeId =
      typeof body.resumeId === "string" && body.resumeId.trim()
        ? body.resumeId.trim()
        : null;

    let resumeContext = "";
    if (resumeId) {
      const { data: resumeRow } = await supabase
        .from("resumes")
        .select(
          "id, title, engineering_branch, target_role, summary, skills, projects, experience"
        )
        .eq("id", resumeId)
        .eq("user_id", user.id)
        .maybeSingle();

      if (resumeRow) {
        resumeContext = formatResumeContextForAI(
          resumeRow as SavedResumeSummary
        );
      }
    }

    try {
      const generated = await generateCareerRoadmapWithGemini({
        branchName: branch.name,
        branchCode: branch.code,
        coreSubjects: branch.coreSubjects,
        toolsAndStandards: branch.toolsAndStandards,
        targetRole,
        currentSemester,
        graduationYear,
        weeklyHours,
        focusTrack,
        resumeContext: resumeContext || undefined,
        generationMode,
        customPrompt: customPrompt || undefined,
      });

      const resolvedRole =
        generationMode === "prompt" && generated.inferredTargetRole
          ? generated.inferredTargetRole
          : targetRole;

      const completionPercentage = computeRoadmapCompletion(
        generated.milestones,
        generated.skillChecklist
      );

      const { data: created, error: insertError } = await supabase
        .from("career_roadmaps")
        .insert({
          user_id: user.id,
          title: generated.title,
          engineering_branch: branch.id,
          target_role: resolvedRole,
          current_semester: currentSemester,
          graduation_year: graduationYear,
          weekly_hours: weeklyHours,
          focus_track: focusTrack,
          milestones: generated.milestones,
          skill_checklist: generated.skillChecklist,
          project_ideas: generated.projectIdeas,
          completion_percentage: completionPercentage,
          ai_summary: generated.aiSummary,
          model_used: generated.modelUsed,
        })
        .select("*")
        .single();

      if (insertError || !created) {
        return NextResponse.json(
          { error: insertError?.message || "Failed to save roadmap." },
          { status: 500 }
        );
      }

      return NextResponse.json({ roadmap: created }, { status: 201 });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to generate roadmap.";
      return NextResponse.json({ error: message }, { status: 500 });
    }
  }

  if (action === "refine_with_prompt") {
    if (!isGeminiConfigured()) {
      return NextResponse.json(
        {
          code: "GEMINI_NOT_CONFIGURED",
          error: "GEMINI_API_KEY is not configured on the server.",
        },
        { status: 503 }
      );
    }

    const roadmapId =
      typeof body.roadmapId === "string" ? body.roadmapId.trim() : "";
    const refinePrompt =
      typeof body.refinePrompt === "string"
        ? body.refinePrompt.trim().slice(0, 1500)
        : "";

    if (!roadmapId || refinePrompt.length < 5) {
      return NextResponse.json(
        { error: "Please enter a clear AI prompt (at least 5 characters) to update this roadmap." },
        { status: 400 }
      );
    }

    const { data: existing, error: fetchError } = await supabase
      .from("career_roadmaps")
      .select("*")
      .eq("id", roadmapId)
      .eq("user_id", user.id)
      .single();

    if (fetchError || !existing) {
      return NextResponse.json(
        { error: "Career roadmap not found." },
        { status: 404 }
      );
    }

    const branch = resolveBranch(existing.engineering_branch);

    try {
      const refined = await refineCareerRoadmapWithPrompt({
        branchName: branch.name,
        branchCode: branch.code,
        coreSubjects: branch.coreSubjects,
        toolsAndStandards: branch.toolsAndStandards,
        targetRole: existing.target_role,
        currentSemester: existing.current_semester,
        weeklyHours: existing.weekly_hours,
        existingTitle: existing.title,
        existingSummary: existing.ai_summary ?? "",
        existingMilestones: Array.isArray(existing.milestones)
          ? (existing.milestones as RoadmapPhaseItem[])
          : [],
        existingSkills: Array.isArray(existing.skill_checklist)
          ? (existing.skill_checklist as RoadmapSkillItem[])
          : [],
        existingProjects: Array.isArray(existing.project_ideas)
          ? (existing.project_ideas as RoadmapProjectBlueprint[])
          : [],
        refinePrompt,
      });

      const completionPercentage = computeRoadmapCompletion(
        refined.milestones,
        refined.skillChecklist
      );

      const { data: updated, error: updateError } = await supabase
        .from("career_roadmaps")
        .update({
          title: refined.title,
          ai_summary: refined.aiSummary,
          milestones: refined.milestones,
          skill_checklist: refined.skillChecklist,
          project_ideas: refined.projectIdeas,
          completion_percentage: completionPercentage,
          model_used: refined.modelUsed,
        })
        .eq("id", existing.id)
        .eq("user_id", user.id)
        .select("*")
        .single();

      if (updateError || !updated) {
        return NextResponse.json(
          { error: "Failed to save refined roadmap." },
          { status: 500 }
        );
      }

      return NextResponse.json({ roadmap: updated });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to update roadmap with prompt.";
      return NextResponse.json({ error: message }, { status: 500 });
    }
  }

  if (action === "toggle_task" || action === "toggle_skill" || action === "add_task") {
    const roadmapId =
      typeof body.roadmapId === "string" ? body.roadmapId.trim() : "";
    if (!roadmapId) {
      return NextResponse.json({ error: "Missing roadmapId." }, { status: 400 });
    }

    const { data: existing, error: fetchError } = await supabase
      .from("career_roadmaps")
      .select("*")
      .eq("id", roadmapId)
      .eq("user_id", user.id)
      .single();

    if (fetchError || !existing) {
      return NextResponse.json(
        { error: "Career roadmap not found." },
        { status: 404 }
      );
    }

    let milestones = Array.isArray(existing.milestones)
      ? (existing.milestones as RoadmapPhaseItem[])
      : [];
    let skillChecklist = Array.isArray(existing.skill_checklist)
      ? (existing.skill_checklist as RoadmapSkillItem[])
      : [];

    if (action === "toggle_task") {
      const phaseId = typeof body.phaseId === "string" ? body.phaseId : "";
      const taskId = typeof body.taskId === "string" ? body.taskId : "";

      milestones = milestones.map((phase) =>
        phase.id === phaseId
          ? {
              ...phase,
              tasks: phase.tasks.map((t) =>
                t.id === taskId ? { ...t, completed: !t.completed } : t
              ),
            }
          : phase
      );
    } else if (action === "toggle_skill") {
      const skillId = typeof body.skillId === "string" ? body.skillId : "";
      const nextStatus =
        typeof body.status === "string" &&
        VALID_SKILL_STATUS.has(body.status as SkillChecklistStatus)
          ? (body.status as SkillChecklistStatus)
          : "in_progress";

      skillChecklist = skillChecklist.map((sk) =>
        sk.id === skillId ? { ...sk, status: nextStatus } : sk
      );
    } else if (action === "add_task") {
      const phaseId = typeof body.phaseId === "string" ? body.phaseId : "";
      const title =
        typeof body.title === "string" ? body.title.trim().slice(0, 160) : "";
      const weeklyTarget =
        typeof body.weeklyTarget === "string" && body.weeklyTarget.trim()
          ? body.weeklyTarget.trim().slice(0, 40)
          : "3 hrs/wk";
      const category =
        typeof body.category === "string" &&
        VALID_TASK_CATEGORIES.has(body.category as RoadmapTaskCategory)
          ? (body.category as RoadmapTaskCategory)
          : "skill";

      if (!title) {
        return NextResponse.json(
          { error: "Task title is required." },
          { status: 400 }
        );
      }

      milestones = milestones.map((phase) =>
        phase.id === phaseId
          ? {
              ...phase,
              tasks: [
                ...phase.tasks,
                {
                  id: `custom-${Date.now()}`,
                  title,
                  category,
                  weeklyTarget,
                  completed: false,
                },
              ],
            }
          : phase
      );
    }

    const completionPercentage = computeRoadmapCompletion(
      milestones,
      skillChecklist
    );

    const { data: updated, error: updateError } = await supabase
      .from("career_roadmaps")
      .update({
        milestones,
        skill_checklist: skillChecklist,
        completion_percentage: completionPercentage,
      })
      .eq("id", existing.id)
      .eq("user_id", user.id)
      .select("*")
      .single();

    if (updateError || !updated) {
      return NextResponse.json(
        { error: "Failed to update roadmap progress." },
        { status: 500 }
      );
    }

    return NextResponse.json({ roadmap: updated });
  }

  return NextResponse.json({ error: "Unsupported action." }, { status: 400 });
}

export async function DELETE(request: Request) {
  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.json(
      { error: "Supabase is not configured." },
      { status: 503 }
    );
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json(
      { error: "Missing career roadmap ID." },
      { status: 400 }
    );
  }

  const { error } = await supabase
    .from("career_roadmaps")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) {
    return NextResponse.json(
      { error: "Failed to delete career roadmap." },
      { status: 500 }
    );
  }

  return NextResponse.json({ deletedId: id });
}
