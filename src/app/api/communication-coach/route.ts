import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { resolveBranch } from "@/data/branches";
import {
  countWordsAndFillers,
  evaluateCommunicationWithGemini,
  generateResumeCoachPromptWithGemini,
  isGeminiConfigured,
} from "@/lib/gemini/client";
import {
  formatResumeContextForAI,
  type SavedResumeSummary,
} from "@/lib/resume/format-context";

const VALID_CATEGORIES = new Set([
  "project_pitch",
  "technical_explanation",
  "behavioral_star",
  "system_tradeoff",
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
    .from("communication_sessions")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(20);

  if (error) {
    return NextResponse.json(
      { error: "Failed to load communication sessions." },
      { status: 500 }
    );
  }

  return NextResponse.json({ sessions: data ?? [] });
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
      { error: "Please sign in to evaluate and save coaching sessions." },
      { status: 401 }
    );
  }

  if (!isGeminiConfigured()) {
    return NextResponse.json(
      {
        code: "GEMINI_NOT_CONFIGURED",
        error:
          "GEMINI_API_KEY is not configured on the server yet. Add your Gemini API key to .env.local (and Vercel Environment Variables) to enable live AI coaching.",
      },
      { status: 503 }
    );
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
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

  const promptCategory =
    typeof body.promptCategory === "string" &&
    VALID_CATEGORIES.has(body.promptCategory)
      ? body.promptCategory
      : "project_pitch";

  const resumeId =
    typeof body.resumeId === "string" && body.resumeId.trim()
      ? body.resumeId.trim()
      : null;

  let resumeContext: string | null = null;
  let resumeTargetRole: string | null = null;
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
      const typedResume = resumeRow as SavedResumeSummary;
      resumeContext = formatResumeContextForAI(typedResume);
      resumeTargetRole = typedResume.target_role;
    }
  }

  if (body.action === "generate_prompt") {
    if (!resumeContext) {
      return NextResponse.json(
        { error: "Selected resume not found or has no content yet." },
        { status: 404 }
      );
    }
    try {
      const prompt = await generateResumeCoachPromptWithGemini({
        branchName: branch.name,
        branchCode: branch.code,
        promptCategory,
        targetRole: resumeTargetRole ?? undefined,
        resumeContext,
      });
      return NextResponse.json({ prompt });
    } catch {
      return NextResponse.json(
        { error: "Failed to generate resume-based coaching prompt." },
        { status: 500 }
      );
    }
  }

  const promptTitle =
    typeof body.promptTitle === "string" ? body.promptTitle.trim() : "";
  const promptQuestion =
    typeof body.promptQuestion === "string" ? body.promptQuestion.trim() : "";
  const studentResponse =
    typeof body.studentResponse === "string" ? body.studentResponse.trim() : "";

  if (!promptTitle || promptTitle.length > 200) {
    return NextResponse.json(
      { error: "Prompt title must be between 1 and 200 characters." },
      { status: 400 }
    );
  }

  if (!promptQuestion || promptQuestion.length > 2000) {
    return NextResponse.json(
      { error: "Prompt question must be between 1 and 2000 characters." },
      { status: 400 }
    );
  }

  if (studentResponse.length < 20 || studentResponse.length > 8000) {
    return NextResponse.json(
      {
        error:
          "Please provide a response between 20 and 8,000 characters so the coach can evaluate it accurately.",
      },
      { status: 400 }
    );
  }

  const { data: profile } = await supabase
    .from("student_profiles")
    .select("target_role")
    .eq("id", user.id)
    .maybeSingle();

  const rawDuration = Number(body.durationSeconds);
  const durationSeconds =
    Number.isFinite(rawDuration) && rawDuration > 0
      ? Math.min(1800, Math.round(rawDuration))
      : null;

  const rawPauses = Number(body.pauseCount);
  const pauseCount =
    Number.isFinite(rawPauses) && rawPauses >= 0
      ? Math.min(100, Math.round(rawPauses))
      : null;

  const metrics = countWordsAndFillers(studentResponse);
  const wordsPerMinute =
    durationSeconds && durationSeconds > 0 && metrics.wordCount > 0
      ? Math.round((metrics.wordCount / durationSeconds) * 60)
      : null;

  try {
    const evaluation = await evaluateCommunicationWithGemini({
      branchName: branch.name,
      branchCode: branch.code,
      promptCategory,
      promptTitle,
      promptQuestion,
      studentResponse,
      targetRole: resumeTargetRole ?? profile?.target_role ?? null,
      resumeContext,
      durationSeconds,
      wordsPerMinute,
      pauseCount,
    });

    const mergedImprovements = [
      ...evaluation.improvements,
      ...evaluation.grammarAndVocab.map((item) => `[Grammar & Vocab] ${item}`),
    ];

    const summaryWithTelemetry =
      durationSeconds && wordsPerMinute
        ? `${evaluation.coachSummary} [Pace: ${wordsPerMinute} WPM • Duration: ${durationSeconds}s${
            pauseCount !== null ? ` • Pauses: ${pauseCount}` : ""
          }]`
        : evaluation.coachSummary;

    const { data: saved, error: insertError } = await supabase
      .from("communication_sessions")
      .insert({
        user_id: user.id,
        engineering_branch: branch.id,
        prompt_category: promptCategory,
        prompt_title: promptTitle,
        prompt_question: promptQuestion,
        student_response: studentResponse,
        word_count: metrics.wordCount,
        filler_word_count: metrics.fillerWordCount,
        clarity_score: evaluation.clarityScore,
        structure_score: evaluation.structureScore,
        technical_precision_score: evaluation.technicalPrecisionScore,
        overall_score: evaluation.overallScore,
        strengths: evaluation.strengths,
        improvements: mergedImprovements,
        improved_rewrite: evaluation.improvedRewrite,
        coach_summary: summaryWithTelemetry,
        model_used: evaluation.modelUsed,
      })
      .select("*")
      .single();

    if (insertError) {
      return NextResponse.json(
        {
          error:
            "AI evaluation completed, but saving the session to Supabase failed. Verify that the communication_sessions table migration has been applied.",
        },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        session: saved,
        deliveryMetrics: {
          durationSeconds,
          wordsPerMinute,
          pauseCount,
          grammarAndVocab: evaluation.grammarAndVocab,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to evaluate response.";
    return NextResponse.json(
      {
        error:
          message === "GEMINI_NOT_CONFIGURED"
            ? "GEMINI_API_KEY is not configured."
            : "Gemini evaluation failed. Please check your API key quota or retry shortly.",
      },
      { status: 502 }
    );
  }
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
      { error: "Missing session id." },
      { status: 400 }
    );
  }

  const { error } = await supabase
    .from("communication_sessions")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) {
    return NextResponse.json(
      { error: "Failed to delete session." },
      { status: 500 }
    );
  }

  return NextResponse.json({ deleted: true });
}
