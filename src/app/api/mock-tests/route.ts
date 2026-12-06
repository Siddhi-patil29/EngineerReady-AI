import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { ENGINEERING_BRANCHES } from "@/data/branches";
import { GEMINI_COACH_MODEL, isGeminiConfigured } from "@/lib/gemini/client";
import {
  generateMockTestWithGemini,
  generateTestDiagnosticWithGemini,
  sanitizeAttemptRecord,
  type MockTestCategory,
  type MockTestDifficulty,
  type MockTestQuestion,
  type TopicAccuracyItem,
} from "@/lib/gemini/mock-tests";

const VALID_CATEGORIES = new Set<MockTestCategory>([
  "core_subjects",
  "quantitative_aptitude",
  "logical_verbal",
  "full_placement",
]);

const VALID_DIFFICULTIES = new Set<MockTestDifficulty>([
  "foundation",
  "placement_ready",
  "advanced",
]);

const CATEGORY_LABELS: Record<MockTestCategory, string> = {
  core_subjects: "Core Engineering Subjects",
  quantitative_aptitude: "Quantitative Aptitude",
  logical_verbal: "Logical & Verbal",
  full_placement: "Full Placement Mock",
};

function sanitizeAnswersMap(raw: unknown): Record<string, number> {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return {};
  }
  const clean: Record<string, number> = {};
  for (const [key, val] of Object.entries(raw)) {
    const idx = Number(val);
    if (
      typeof key === "string" &&
      key.length > 0 &&
      key.length <= 32 &&
      Number.isInteger(idx) &&
      idx >= 0 &&
      idx <= 3
    ) {
      clean[key] = idx;
    }
  }
  return clean;
}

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
    .from("mock_test_attempts")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(20);

  if (error) {
    return NextResponse.json(
      { error: "Failed to load mock test attempts." },
      { status: 500 }
    );
  }

  const attempts = Array.isArray(data)
    ? data.map((row) => sanitizeAttemptRecord(row))
    : [];

  return NextResponse.json({ attempts });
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
      { error: "Please sign in to take Engineering Mock Tests." },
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

  if (action === "start") {
    if (!isGeminiConfigured()) {
      return NextResponse.json(
        {
          code: "GEMINI_NOT_CONFIGURED",
          error: "GEMINI_API_KEY is not configured on the server.",
        },
        { status: 503 }
      );
    }

    const branchId =
      typeof body.engineeringBranch === "string" ? body.engineeringBranch : "";
    const branch = ENGINEERING_BRANCHES.find((b) => b.id === branchId);
    if (!branch) {
      return NextResponse.json(
        { error: "Invalid engineering branch." },
        { status: 400 }
      );
    }

    const testCategory =
      typeof body.testCategory === "string" &&
      VALID_CATEGORIES.has(body.testCategory as MockTestCategory)
        ? (body.testCategory as MockTestCategory)
        : "core_subjects";

    const difficulty =
      typeof body.difficulty === "string" &&
      VALID_DIFFICULTIES.has(body.difficulty as MockTestDifficulty)
        ? (body.difficulty as MockTestDifficulty)
        : "placement_ready";

    const rawCount = Number(body.questionCount);
    const questionCount = Number.isFinite(rawCount)
      ? Math.max(3, Math.min(30, Math.round(rawCount)))
      : 10;

    const rawDuration = Number(body.durationMinutes);
    const durationMinutes =
      Number.isFinite(rawDuration) && rawDuration >= 3
        ? Math.max(3, Math.min(90, Math.round(rawDuration)))
        : Math.max(5, Math.min(60, Math.round(questionCount * 1.5)));

    const topicFocus =
      typeof body.topicFocus === "string" ? body.topicFocus.trim().slice(0, 120) : "";

    const rawTitle = topicFocus
      ? `${branch.code}: ${CATEGORY_LABELS[testCategory]} — ${topicFocus}`
      : `${branch.code}: ${CATEGORY_LABELS[testCategory]}`;
    const title = rawTitle.slice(0, 160);

    try {
      const questions = await generateMockTestWithGemini({
        branchName: branch.name,
        branchCode: branch.code,
        coreSubjects: branch.coreSubjects,
        toolsAndStandards: branch.toolsAndStandards,
        testCategory,
        difficulty,
        topicFocus,
        questionCount,
      });

      const { data: created, error: insertError } = await supabase
        .from("mock_test_attempts")
        .insert({
          user_id: user.id,
          title,
          engineering_branch: branch.id,
          test_category: testCategory,
          difficulty,
          topic_focus: topicFocus,
          status: "in_progress",
          question_count: questions.length,
          duration_minutes: durationMinutes,
          questions,
          selected_answers: {},
          model_used: GEMINI_COACH_MODEL,
        })
        .select("*")
        .single();

      if (insertError || !created) {
        return NextResponse.json(
          { error: insertError?.message || "Failed to save mock test attempt." },
          { status: 500 }
        );
      }

      return NextResponse.json(
        { attempt: sanitizeAttemptRecord(created) },
        { status: 201 }
      );
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to generate mock test.";
      return NextResponse.json({ error: message }, { status: 500 });
    }
  }

  if (action === "save_progress") {
    const attemptId =
      typeof body.attemptId === "string" ? body.attemptId.trim() : "";
    if (!attemptId) {
      return NextResponse.json(
        { error: "Missing mock test attempt ID." },
        { status: 400 }
      );
    }

    const selectedAnswers = sanitizeAnswersMap(body.selectedAnswers);

    const { error: updateError } = await supabase
      .from("mock_test_attempts")
      .update({ selected_answers: selectedAnswers })
      .eq("id", attemptId)
      .eq("user_id", user.id)
      .eq("status", "in_progress");

    if (updateError) {
      return NextResponse.json(
        { error: "Failed to save exam progress." },
        { status: 500 }
      );
    }

    return NextResponse.json({ ok: true });
  }

  if (action === "submit") {
    const attemptId =
      typeof body.attemptId === "string" ? body.attemptId.trim() : "";
    if (!attemptId) {
      return NextResponse.json(
        { error: "Missing mock test attempt ID." },
        { status: 400 }
      );
    }

    const { data: existing, error: fetchError } = await supabase
      .from("mock_test_attempts")
      .select("*")
      .eq("id", attemptId)
      .eq("user_id", user.id)
      .single();

    if (fetchError || !existing) {
      return NextResponse.json(
        { error: "Mock test attempt not found." },
        { status: 404 }
      );
    }

    if (existing.status === "completed") {
      return NextResponse.json({ attempt: sanitizeAttemptRecord(existing) });
    }

    const questions = Array.isArray(existing.questions)
      ? (existing.questions as MockTestQuestion[])
      : [];

    if (questions.length === 0) {
      return NextResponse.json(
        { error: "Mock test has no questions to grade." },
        { status: 400 }
      );
    }

    const submittedAnswers =
      body.selectedAnswers !== undefined
        ? sanitizeAnswersMap(body.selectedAnswers)
        : sanitizeAnswersMap(existing.selected_answers);

    let correctCount = 0;
    const topicStats = new Map<string, { correct: number; total: number }>();

    for (const q of questions) {
      const chosen = submittedAnswers[q.id];
      const isCorrect = typeof chosen === "number" && chosen === q.correctIndex;
      if (isCorrect) {
        correctCount += 1;
      }

      const topicName = q.topic?.trim() || "Core Engineering";
      const prev = topicStats.get(topicName) ?? { correct: 0, total: 0 };
      topicStats.set(topicName, {
        correct: prev.correct + (isCorrect ? 1 : 0),
        total: prev.total + 1,
      });
    }

    const scorePercentage = Math.round((correctCount / questions.length) * 100);
    const topicBreakdown: TopicAccuracyItem[] = Array.from(
      topicStats.entries()
    ).map(([topic, stat]) => ({
      topic,
      correct: stat.correct,
      total: stat.total,
      accuracy: Math.round((stat.correct / stat.total) * 100),
    }));

    const maxSeconds = Number(existing.duration_minutes || 15) * 60 + 60;
    const rawTime = Number(body.timeSpentSeconds);
    const timeSpentSeconds = Number.isFinite(rawTime)
      ? Math.max(0, Math.min(maxSeconds, Math.round(rawTime)))
      : 0;

    const branch =
      ENGINEERING_BRANCHES.find((b) => b.id === existing.engineering_branch) ??
      ENGINEERING_BRANCHES[0];

    const aiStudyPlan = await generateTestDiagnosticWithGemini({
      branchName: branch.name,
      branchCode: branch.code,
      testCategory: existing.test_category as MockTestCategory,
      difficulty: existing.difficulty as MockTestDifficulty,
      scorePercentage,
      correctCount,
      questionCount: questions.length,
      topicBreakdown,
    });

    const { data: updated, error: updateError } = await supabase
      .from("mock_test_attempts")
      .update({
        status: "completed",
        selected_answers: submittedAnswers,
        correct_count: correctCount,
        score_percentage: scorePercentage,
        time_spent_seconds: timeSpentSeconds,
        topic_breakdown: topicBreakdown,
        ai_study_plan: aiStudyPlan,
        completed_at: new Date().toISOString(),
      })
      .eq("id", existing.id)
      .eq("user_id", user.id)
      .select("*")
      .single();

    if (updateError || !updated) {
      return NextResponse.json(
        { error: "Failed to submit and save test score." },
        { status: 500 }
      );
    }

    return NextResponse.json({ attempt: sanitizeAttemptRecord(updated) });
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
      { error: "Missing mock test attempt ID." },
      { status: 400 }
    );
  }

  const { error } = await supabase
    .from("mock_test_attempts")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) {
    return NextResponse.json(
      { error: "Failed to delete mock test attempt." },
      { status: 500 }
    );
  }

  return NextResponse.json({ deletedId: id });
}
