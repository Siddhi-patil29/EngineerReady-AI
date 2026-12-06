import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { ENGINEERING_BRANCHES } from "@/data/branches";
import { GEMINI_COACH_MODEL, isGeminiConfigured } from "@/lib/gemini/client";
import {
  evaluateTurnAndAdvance,
  generateOpeningQuestion,
  type InterviewDifficulty,
  type InterviewTurn,
  type InterviewType,
} from "@/lib/gemini/interview";
import {
  formatResumeContextForAI,
  type SavedResumeSummary,
} from "@/lib/resume/format-context";

const VALID_TYPES = new Set<InterviewType>([
  "technical",
  "hr_behavioral",
  "core_fundamentals",
  "mixed",
]);

const VALID_DIFFICULTIES = new Set<InterviewDifficulty>([
  "internship",
  "entry_level",
  "advanced",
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
    .from("mock_interviews")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(20);

  if (error) {
    return NextResponse.json(
      { error: "Failed to load mock interviews." },
      { status: 500 }
    );
  }

  return NextResponse.json({ interviews: data ?? [] });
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
      { error: "Please sign in to run AI Mock Interviews." },
      { status: 401 }
    );
  }

  if (!isGeminiConfigured()) {
    return NextResponse.json(
      {
        code: "GEMINI_NOT_CONFIGURED",
        error: "GEMINI_API_KEY is not configured on the server.",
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

  const action = body.action;

  if (action === "start") {
    const branchId =
      typeof body.engineeringBranch === "string" ? body.engineeringBranch : "";
    const branch = ENGINEERING_BRANCHES.find((b) => b.id === branchId);
    if (!branch) {
      return NextResponse.json(
        { error: "Invalid engineering branch." },
        { status: 400 }
      );
    }

    const interviewType =
      typeof body.interviewType === "string" &&
      VALID_TYPES.has(body.interviewType as InterviewType)
        ? (body.interviewType as InterviewType)
        : "mixed";

    const difficulty =
      typeof body.difficulty === "string" &&
      VALID_DIFFICULTIES.has(body.difficulty as InterviewDifficulty)
        ? (body.difficulty as InterviewDifficulty)
        : "entry_level";

    const targetRole =
      typeof body.targetRole === "string" && body.targetRole.trim()
        ? body.targetRole.trim().slice(0, 120)
        : branch.targetRoles[0] ?? "Graduate Engineer";

    const rawTotal = Number(body.totalQuestions);
    const rawCustom = Array.isArray(body.customQuestions)
      ? body.customQuestions
          .filter((item): item is string => typeof item === "string")
          .map((item) => item.trim().slice(0, 1000))
          .filter(Boolean)
          .slice(0, 5)
      : [];
    const onlyCustomQuestions =
      Boolean(body.onlyCustomQuestions) && rawCustom.length > 0;

    const totalQuestions = onlyCustomQuestions
      ? rawCustom.length
      : Math.max(
          rawCustom.length,
          Number.isInteger(rawTotal) && rawTotal >= 3 && rawTotal <= 5
            ? rawTotal
            : 4
        );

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
      let initialTurn: InterviewTurn;
      if (rawCustom.length > 0) {
        initialTurn = {
          index: 0,
          topic: "Custom Practice Q1",
          question: rawCustom[0],
        };
      } else {
        const opening = await generateOpeningQuestion({
          branchName: branch.name,
          branchCode: branch.code,
          coreSubjects: branch.coreSubjects,
          interviewFocus: branch.interviewFocus,
          interviewType,
          difficulty,
          targetRole,
          resumeContext: resumeContext || undefined,
        });
        initialTurn = {
          index: 0,
          topic: opening.topic,
          question: opening.question,
        };
      }

      const initialTranscript: InterviewTurn[] = [initialTurn];

      const { data: created, error: insertError } = await supabase
        .from("mock_interviews")
        .insert({
          user_id: user.id,
          engineering_branch: branch.id,
          interview_type: interviewType,
          difficulty,
          target_role: targetRole,
          status: "in_progress",
          total_questions: totalQuestions,
          current_question_index: 0,
          transcript: initialTranscript,
          custom_questions: rawCustom,
          resume_context: resumeContext,
          model_used: GEMINI_COACH_MODEL,
        })
        .select("*")
        .single();

      if (insertError) {
        return NextResponse.json(
          {
            error:
              "Failed to save mock interview session. Verify that the mock_interviews migration is applied.",
          },
          { status: 500 }
        );
      }

      return NextResponse.json({ interview: created }, { status: 201 });
    } catch {
      return NextResponse.json(
        { error: "Failed to generate opening interview question." },
        { status: 502 }
      );
    }
  }

  if (action === "answer") {
    const interviewId =
      typeof body.interviewId === "string" ? body.interviewId : "";
    const answer = typeof body.answer === "string" ? body.answer.trim() : "";

    if (!interviewId) {
      return NextResponse.json(
        { error: "Missing interviewId." },
        { status: 400 }
      );
    }

    if (answer.length < 20 || answer.length > 8000) {
      return NextResponse.json(
        {
          error:
            "Please provide a response between 20 and 8,000 characters before submitting.",
        },
        { status: 400 }
      );
    }

    const { data: existing, error: fetchError } = await supabase
      .from("mock_interviews")
      .select("*")
      .eq("id", interviewId)
      .eq("user_id", user.id)
      .maybeSingle();

    if (fetchError || !existing) {
      return NextResponse.json(
        { error: "Interview session not found." },
        { status: 404 }
      );
    }

    if (existing.status === "completed") {
      return NextResponse.json(
        { error: "This interview session is already completed." },
        { status: 400 }
      );
    }

    const branch =
      ENGINEERING_BRANCHES.find((b) => b.id === existing.engineering_branch) ??
      ENGINEERING_BRANCHES[0];

    const transcript = Array.isArray(existing.transcript)
      ? ([...existing.transcript] as InterviewTurn[])
      : [];

    if (transcript.length === 0) {
      return NextResponse.json(
        { error: "Interview transcript is empty." },
        { status: 400 }
      );
    }

    const lastIdx = transcript.length - 1;
    transcript[lastIdx] = {
      ...transcript[lastIdx],
      answer,
    };

    const customList = Array.isArray(existing.custom_questions)
      ? existing.custom_questions.filter(
          (item: unknown): item is string =>
            typeof item === "string" && item.trim().length > 0
        )
      : [];
    const nextCustomQuestion = customList[transcript.length];

    try {
      const outcome = await evaluateTurnAndAdvance({
        context: {
          branchName: branch.name,
          branchCode: branch.code,
          coreSubjects: branch.coreSubjects,
          interviewFocus: branch.interviewFocus,
          interviewType: existing.interview_type as InterviewType,
          difficulty: existing.difficulty as InterviewDifficulty,
          targetRole: existing.target_role,
          resumeContext:
            typeof existing.resume_context === "string"
              ? existing.resume_context
              : undefined,
        },
        transcript,
        totalQuestions: existing.total_questions,
        hasCustomNextQuestion: Boolean(nextCustomQuestion),
      });

      transcript[lastIdx] = {
        ...transcript[lastIdx],
        turnScore: outcome.turnScore,
        turnFeedback: outcome.turnFeedback,
        missingConcepts: outcome.missingConcepts,
      };

      const isFinal = Boolean(outcome.finalEvaluation);
      if (!isFinal && nextCustomQuestion) {
        transcript.push({
          index: transcript.length,
          topic: `Custom Practice Q${transcript.length + 1}`,
          question: nextCustomQuestion,
        });
      } else if (!isFinal && outcome.nextQuestion && outcome.nextTopic) {
        transcript.push({
          index: transcript.length,
          topic: outcome.nextTopic,
          question: outcome.nextQuestion,
        });
      }

      const updatePayload: Record<string, unknown> = {
        transcript,
        current_question_index: isFinal
          ? existing.total_questions - 1
          : transcript.length - 1,
      };

      if (outcome.finalEvaluation) {
        updatePayload.status = "completed";
        updatePayload.technical_score = outcome.finalEvaluation.technicalScore;
        updatePayload.problem_solving_score =
          outcome.finalEvaluation.problemSolvingScore;
        updatePayload.communication_score =
          outcome.finalEvaluation.communicationScore;
        updatePayload.overall_score = outcome.finalEvaluation.overallScore;
        updatePayload.hire_readiness = outcome.finalEvaluation.hireReadiness;
        updatePayload.strengths = outcome.finalEvaluation.strengths;
        updatePayload.gaps = outcome.finalEvaluation.gaps;
        updatePayload.final_summary = outcome.finalEvaluation.finalSummary;
        updatePayload.completed_at = new Date().toISOString();
      }

      const { data: updated, error: updateError } = await supabase
        .from("mock_interviews")
        .update(updatePayload)
        .eq("id", interviewId)
        .eq("user_id", user.id)
        .select("*")
        .single();

      if (updateError) {
        return NextResponse.json(
          { error: "Failed to save interview progress." },
          { status: 500 }
        );
      }

      return NextResponse.json({ interview: updated });
    } catch {
      return NextResponse.json(
        { error: "Gemini interview evaluation failed. Please retry." },
        { status: 502 }
      );
    }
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
      { error: "Missing interview id." },
      { status: 400 }
    );
  }

  const { error } = await supabase
    .from("mock_interviews")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) {
    return NextResponse.json(
      { error: "Failed to delete mock interview." },
      { status: 500 }
    );
  }

  return NextResponse.json({ deleted: true });
}
