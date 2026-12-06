import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { resolveBranch } from "@/data/branches";
import { isGeminiConfigured } from "@/lib/gemini/client";
import {
  computePlaybookProgress,
  generatePlacementPlaybookWithGemini,
  type ApplicationChecklistItem,
  type ApplicationDriveType,
  type ApplicationStage,
  type PlacementHiringTier,
  type PlaybookChecklistItem,
} from "@/lib/gemini/placement";
import {
  formatResumeContextForAI,
  type SavedResumeSummary,
} from "@/lib/resume/format-context";

const VALID_TIERS = new Set<PlacementHiringTier>([
  "service_it",
  "product_tech",
  "core_psu",
  "startup_intern",
]);

const VALID_DRIVE_TYPES = new Set<ApplicationDriveType>([
  "campus_drive",
  "off_campus",
  "internship",
  "referral",
]);

const VALID_STAGES = new Set<ApplicationStage>([
  "saved",
  "applied",
  "oa_test",
  "interviewing",
  "offer",
  "rejected",
]);

const DEFAULT_APP_CHECKLIST: ApplicationChecklistItem[] = [
  { id: "app-1", label: "Resume tailored with JD keywords", done: false },
  { id: "app-2", label: "Mock Test on core / aptitude track", done: false },
  { id: "app-3", label: "Company interview pattern reviewed", done: false },
  { id: "app-4", label: "1-on-1 AI Mock Interview completed", done: false },
];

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

  const [appsRes, playbooksRes] = await Promise.all([
    supabase
      .from("placement_applications")
      .select("*")
      .eq("user_id", user.id)
      .order("updated_at", { ascending: false })
      .limit(40),
    supabase
      .from("placement_playbooks")
      .select("*")
      .eq("user_id", user.id)
      .order("updated_at", { ascending: false })
      .limit(20),
  ]);

  if (appsRes.error || playbooksRes.error) {
    return NextResponse.json(
      { error: "Failed to load placement preparation data." },
      { status: 500 }
    );
  }

  return NextResponse.json({
    applications: appsRes.data ?? [],
    playbooks: playbooksRes.data ?? [],
  });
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
      { error: "Please sign in to use Job and Placement Preparation." },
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

  if (action === "generate_playbook") {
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

    const companyOrTrack =
      typeof body.companyOrTrack === "string"
        ? body.companyOrTrack.trim().slice(0, 150)
        : "";
    if (!companyOrTrack) {
      return NextResponse.json(
        { error: "Enter a company name or hiring track (e.g., Amazon SDE, L&T GET)." },
        { status: 400 }
      );
    }

    const targetRole =
      typeof body.targetRole === "string" && body.targetRole.trim()
        ? body.targetRole.trim().slice(0, 120)
        : branch.targetRoles[0] ?? "Graduate Engineer";

    const hiringTier =
      typeof body.hiringTier === "string" &&
      VALID_TIERS.has(body.hiringTier as PlacementHiringTier)
        ? (body.hiringTier as PlacementHiringTier)
        : "product_tech";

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
      const generated = await generatePlacementPlaybookWithGemini({
        branchName: branch.name,
        branchCode: branch.code,
        coreSubjects: branch.coreSubjects,
        toolsAndStandards: branch.toolsAndStandards,
        companyOrTrack,
        targetRole,
        hiringTier,
        jobDescription:
          typeof body.jobDescription === "string"
            ? body.jobDescription.trim().slice(0, 2000)
            : undefined,
        resumeContext: resumeContext || undefined,
      });

      const { data: created, error: insertError } = await supabase
        .from("placement_playbooks")
        .insert({
          user_id: user.id,
          company_or_track: companyOrTrack,
          target_role: targetRole,
          engineering_branch: branch.id,
          hiring_tier: hiringTier,
          overview: generated.overview,
          selection_rounds: generated.selectionRounds,
          must_prepare_topics: generated.mustPrepareTopics,
          likely_questions: generated.likelyQuestions,
          prep_checklist: generated.prepChecklist,
          completion_percentage: 0,
          model_used: generated.modelUsed,
        })
        .select("*")
        .single();

      if (insertError || !created) {
        return NextResponse.json(
          { error: insertError?.message || "Failed to save playbook." },
          { status: 500 }
        );
      }

      return NextResponse.json({ playbook: created }, { status: 201 });
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Failed to generate playbook.";
      return NextResponse.json({ error: msg }, { status: 500 });
    }
  }

  if (action === "toggle_playbook_item") {
    const playbookId =
      typeof body.playbookId === "string" ? body.playbookId.trim() : "";
    const itemId = typeof body.itemId === "string" ? body.itemId.trim() : "";

    if (!playbookId || !itemId) {
      return NextResponse.json(
        { error: "Missing playbook or checklist item ID." },
        { status: 400 }
      );
    }

    const { data: existing, error: fetchError } = await supabase
      .from("placement_playbooks")
      .select("*")
      .eq("id", playbookId)
      .eq("user_id", user.id)
      .single();

    if (fetchError || !existing) {
      return NextResponse.json(
        { error: "Placement playbook not found." },
        { status: 404 }
      );
    }

    const checklist = Array.isArray(existing.prep_checklist)
      ? (existing.prep_checklist as PlaybookChecklistItem[]).map((item) =>
          item.id === itemId ? { ...item, completed: !item.completed } : item
        )
      : [];

    const completionPercentage = computePlaybookProgress(checklist);

    const { data: updated, error: updateError } = await supabase
      .from("placement_playbooks")
      .update({
        prep_checklist: checklist,
        completion_percentage: completionPercentage,
      })
      .eq("id", existing.id)
      .eq("user_id", user.id)
      .select("*")
      .single();

    if (updateError || !updated) {
      return NextResponse.json(
        { error: "Failed to update playbook progress." },
        { status: 500 }
      );
    }

    return NextResponse.json({ playbook: updated });
  }

  if (action === "create_application") {
    const companyName =
      typeof body.companyName === "string"
        ? body.companyName.trim().slice(0, 140)
        : "";
    const roleTitle =
      typeof body.roleTitle === "string"
        ? body.roleTitle.trim().slice(0, 140)
        : "";

    if (!companyName || !roleTitle) {
      return NextResponse.json(
        { error: "Company name and role title are required." },
        { status: 400 }
      );
    }

    const rawBranch =
      typeof body.engineeringBranch === "string" && body.engineeringBranch.trim()
        ? body.engineeringBranch.trim()
        : "cse";
    const branch = resolveBranch(rawBranch);

    const driveType =
      typeof body.driveType === "string" &&
      VALID_DRIVE_TYPES.has(body.driveType as ApplicationDriveType)
        ? (body.driveType as ApplicationDriveType)
        : "campus_drive";

    const stage =
      typeof body.stage === "string" &&
      VALID_STAGES.has(body.stage as ApplicationStage)
        ? (body.stage as ApplicationStage)
        : "saved";

    const packageCtc =
      typeof body.packageCtc === "string"
        ? body.packageCtc.trim().slice(0, 60)
        : "";
    const applicationUrl =
      typeof body.applicationUrl === "string"
        ? body.applicationUrl.trim().slice(0, 300)
        : "";
    const notes =
      typeof body.notes === "string" ? body.notes.trim().slice(0, 1200) : "";
    const deadlineDate =
      typeof body.deadlineDate === "string" &&
      /^\d{4}-\d{2}-\d{2}$/.test(body.deadlineDate.trim())
        ? body.deadlineDate.trim()
        : null;

    const { data: created, error: insertError } = await supabase
      .from("placement_applications")
      .insert({
        user_id: user.id,
        company_name: companyName,
        role_title: roleTitle,
        drive_type: driveType,
        engineering_branch: branch.id,
        stage,
        package_ctc: packageCtc,
        application_url: applicationUrl,
        deadline_date: deadlineDate,
        notes,
        readiness_checklist: DEFAULT_APP_CHECKLIST,
      })
      .select("*")
      .single();

    if (insertError || !created) {
      return NextResponse.json(
        { error: insertError?.message || "Failed to save application." },
        { status: 500 }
      );
    }

    return NextResponse.json({ application: created }, { status: 201 });
  }

  if (action === "update_application") {
    const applicationId =
      typeof body.applicationId === "string" ? body.applicationId.trim() : "";
    if (!applicationId) {
      return NextResponse.json(
        { error: "Missing application ID." },
        { status: 400 }
      );
    }

    const { data: existing, error: fetchError } = await supabase
      .from("placement_applications")
      .select("*")
      .eq("id", applicationId)
      .eq("user_id", user.id)
      .single();

    if (fetchError || !existing) {
      return NextResponse.json(
        { error: "Application not found." },
        { status: 404 }
      );
    }

    const patch: Record<string, unknown> = {};

    if (
      typeof body.stage === "string" &&
      VALID_STAGES.has(body.stage as ApplicationStage)
    ) {
      patch.stage = body.stage;
    }

    if (typeof body.notes === "string") {
      patch.notes = body.notes.trim().slice(0, 1200);
    }

    if (typeof body.toggleChecklistId === "string" && body.toggleChecklistId) {
      const checklist = Array.isArray(existing.readiness_checklist)
        ? (existing.readiness_checklist as ApplicationChecklistItem[]).map(
            (item) =>
              item.id === body.toggleChecklistId
                ? { ...item, done: !item.done }
                : item
          )
        : [];
      patch.readiness_checklist = checklist;
    }

    const { data: updated, error: updateError } = await supabase
      .from("placement_applications")
      .update(patch)
      .eq("id", existing.id)
      .eq("user_id", user.id)
      .select("*")
      .single();

    if (updateError || !updated) {
      return NextResponse.json(
        { error: "Failed to update application." },
        { status: 500 }
      );
    }

    return NextResponse.json({ application: updated });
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
  const type = searchParams.get("type");
  const id = searchParams.get("id");
  if (!id || (type !== "application" && type !== "playbook")) {
    return NextResponse.json(
      { error: "Missing valid placement record type or ID." },
      { status: 400 }
    );
  }

  const table =
    type === "application" ? "placement_applications" : "placement_playbooks";

  const { error } = await supabase
    .from(table)
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) {
    return NextResponse.json(
      { error: "Failed to delete placement record." },
      { status: 500 }
    );
  }

  return NextResponse.json({ deletedId: id, type });
}
