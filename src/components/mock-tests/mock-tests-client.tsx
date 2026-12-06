"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Award,
  BarChart3,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Clock,
  Flag,
  Info,
  Play,
  RotateCcw,
  Sparkles,
  Target,
  Trash2,
  XCircle,
} from "lucide-react";
import { ENGINEERING_BRANCHES } from "@/data/branches";
import type { DashboardUserSummary } from "@/components/dashboard/topbar";
import type {
  MockTestCategory,
  MockTestDifficulty,
  SanitizedMockTestQuestion,
  TopicAccuracyItem,
} from "@/lib/gemini/mock-tests";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export interface MockTestAttemptRecord {
  id: string;
  title: string;
  engineering_branch: string;
  test_category: MockTestCategory;
  difficulty: MockTestDifficulty;
  topic_focus: string;
  status: "in_progress" | "completed";
  question_count: number;
  duration_minutes: number;
  questions: SanitizedMockTestQuestion[];
  selected_answers: Record<string, number>;
  correct_count: number | null;
  score_percentage: number | null;
  time_spent_seconds: number | null;
  topic_breakdown: TopicAccuracyItem[];
  ai_study_plan: string | null;
  model_used: string;
  created_at: string;
  completed_at: string | null;
}

interface MockTestsClientProps {
  user: DashboardUserSummary;
  geminiConfigured: boolean;
  initialAttempts: MockTestAttemptRecord[];
}

const TEST_CATEGORIES: {
  id: MockTestCategory;
  label: string;
  description: string;
}[] = [
  {
    id: "core_subjects",
    label: "Core Branch Subjects",
    description: "Deep conceptual & problem-solving MCQs for your discipline.",
  },
  {
    id: "full_placement",
    label: "Full Placement Mock",
    description: "60% core branch + 25% quantitative + 15% logical reasoning.",
  },
  {
    id: "quantitative_aptitude",
    label: "Quantitative Aptitude",
    description: "Probability, speed-distance, percentages & numericals.",
  },
  {
    id: "logical_verbal",
    label: "Logical & Verbal Reasoning",
    description: "Deduction puzzles, sequences & technical comprehension.",
  },
];

const DIFFICULTIES: { id: MockTestDifficulty; label: string }[] = [
  { id: "foundation", label: "Foundation (1st–2nd Year Core)" },
  { id: "placement_ready", label: "Placement Ready (Campus Drives)" },
  { id: "advanced", label: "Advanced (GATE / Top Product Tier)" },
];

function formatTimer(seconds: number): string {
  const safe = Math.max(0, seconds);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function MockTestsClient({
  user,
  geminiConfigured,
  initialAttempts,
}: MockTestsClientProps) {
  const defaultBranch = ENGINEERING_BRANCHES.some((b) => b.id === user.branchId)
    ? user.branchId
    : "cse-it";

  const [branchId, setBranchId] = useState(defaultBranch);
  const [testCategory, setTestCategory] =
    useState<MockTestCategory>("core_subjects");
  const [difficulty, setDifficulty] =
    useState<MockTestDifficulty>("placement_ready");
  const [questionCount, setQuestionCount] = useState("10");
  const [customQuestionCount, setCustomQuestionCount] = useState("12");
  const [customDurationMinutes, setCustomDurationMinutes] = useState("");
  const [topicFocus, setTopicFocus] = useState("");

  const [attempts, setAttempts] =
    useState<MockTestAttemptRecord[]>(initialAttempts);
  const [activeAttempt, setActiveAttempt] =
    useState<MockTestAttemptRecord | null>(initialAttempts[0] ?? null);
  const [showSetup, setShowSetup] = useState(initialAttempts.length === 0);

  // Exam runner state
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<
    Record<string, number>
  >(initialAttempts[0]?.selected_answers ?? {});
  const [flaggedIds, setFlaggedIds] = useState<Record<string, boolean>>({});
  const [secondsLeft, setSecondsLeft] = useState<number>(
    (initialAttempts[0]?.duration_minutes ?? 15) * 60
  );
  const [reviewFilter, setReviewFilter] = useState<"all" | "wrong" | "correct">(
    "all"
  );

  const [isStarting, setIsStarting] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const autoSubmitTriggeredRef = useRef<string | null>(null);

  const activeBranch =
    ENGINEERING_BRANCHES.find((b) => b.id === branchId) ??
    ENGINEERING_BRANCHES[0];

  const loadAttemptIntoState = useCallback((attempt: MockTestAttemptRecord) => {
    setActiveAttempt(attempt);
    setSelectedAnswers(attempt.selected_answers ?? {});
    setCurrentIndex(0);
    setFlaggedIds({});
    setReviewFilter("all");
    setErrorMessage(null);
    autoSubmitTriggeredRef.current = null;
    if (attempt.status === "in_progress") {
      const elapsedSeconds = Math.max(
        0,
        Math.floor((Date.now() - new Date(attempt.created_at).getTime()) / 1000)
      );
      const totalAllowed = attempt.duration_minutes * 60;
      setSecondsLeft(Math.max(10, totalAllowed - elapsedSeconds));
    }
  }, []);

  const handleSubmitTest = useCallback(
    async (attemptOverride?: MockTestAttemptRecord) => {
      const target = attemptOverride ?? activeAttempt;
      if (!target || target.status !== "in_progress" || isSubmitting) return;

      setIsSubmitting(true);
      setErrorMessage(null);

      const totalSeconds = target.duration_minutes * 60;
      const spent = Math.max(1, totalSeconds - secondsLeft);

      try {
        const res = await fetch("/api/mock-tests", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "submit",
            attemptId: target.id,
            selectedAnswers,
            timeSpentSeconds: spent,
          }),
        });
        const data = (await res.json()) as {
          attempt?: MockTestAttemptRecord;
          error?: string;
        };

        if (!res.ok || !data.attempt) {
          setErrorMessage(
            data.error || "Failed to submit test answers. Please retry."
          );
          return;
        }

        const graded = data.attempt;
        setActiveAttempt(graded);
        setSelectedAnswers(graded.selected_answers ?? {});
        setAttempts((prev) =>
          prev.map((item) => (item.id === graded.id ? graded : item))
        );
      } catch {
        setErrorMessage("Network error while submitting test. Please retry.");
      } finally {
        setIsSubmitting(false);
      }
    },
    [activeAttempt, isSubmitting, secondsLeft, selectedAnswers]
  );

  // Live countdown timer when taking an active test
  useEffect(() => {
    if (!activeAttempt || activeAttempt.status !== "in_progress" || showSetup) {
      return;
    }

    const interval = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [activeAttempt, showSetup]);

  // Auto-submit once countdown reaches zero
  useEffect(() => {
    if (
      activeAttempt &&
      activeAttempt.status === "in_progress" &&
      !showSetup &&
      secondsLeft === 0 &&
      !isSubmitting &&
      autoSubmitTriggeredRef.current !== activeAttempt.id
    ) {
      autoSubmitTriggeredRef.current = activeAttempt.id;
      void handleSubmitTest(activeAttempt);
    }
  }, [activeAttempt, handleSubmitTest, isSubmitting, secondsLeft, showSetup]);

  async function handleStartTest(e: React.FormEvent) {
    e.preventDefault();
    setErrorMessage(null);
    setIsStarting(true);

    const resolvedCount =
      questionCount === "custom"
        ? Math.max(3, Math.min(30, Math.round(Number(customQuestionCount) || 10)))
        : Number(questionCount);
    const resolvedDuration = customDurationMinutes.trim()
      ? Math.max(3, Math.min(90, Math.round(Number(customDurationMinutes) || 15)))
      : undefined;

    try {
      const res = await fetch("/api/mock-tests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "start",
          engineeringBranch: branchId,
          testCategory,
          difficulty,
          questionCount: resolvedCount,
          durationMinutes: resolvedDuration,
          topicFocus: topicFocus.trim(),
        }),
      });

      const data = (await res.json()) as {
        attempt?: MockTestAttemptRecord;
        error?: string;
      };

      if (!res.ok || !data.attempt) {
        setErrorMessage(data.error || "Unable to generate mock test.");
        return;
      }

      setAttempts((prev) => [data.attempt!, ...prev]);
      loadAttemptIntoState(data.attempt);
      setShowSetup(false);
    } catch {
      setErrorMessage("Network error while generating test. Please try again.");
    } finally {
      setIsStarting(false);
    }
  }

  async function handleSelectOption(questionId: string, optionIdx: number) {
    if (!activeAttempt || activeAttempt.status !== "in_progress") return;
    const nextAnswers = { ...selectedAnswers, [questionId]: optionIdx };
    setSelectedAnswers(nextAnswers);

    try {
      await fetch("/api/mock-tests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "save_progress",
          attemptId: activeAttempt.id,
          selectedAnswers: nextAnswers,
        }),
      });
    } catch {
      // Non-blocking background sync
    }
  }

  async function handleDeleteAttempt(id: string) {
    setDeletingId(id);
    try {
      const res = await fetch(`/api/mock-tests?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (res.ok) {
        const remaining = attempts.filter((a) => a.id !== id);
        setAttempts(remaining);
        if (activeAttempt?.id === id) {
          if (remaining[0]) {
            loadAttemptIntoState(remaining[0]);
          } else {
            setActiveAttempt(null);
            setShowSetup(true);
          }
        }
      }
    } finally {
      setDeletingId(null);
    }
  }

  const questions = activeAttempt?.questions ?? [];
  const currentQuestion = questions[currentIndex];
  const answeredCount = questions.filter(
    (q) => typeof selectedAnswers[q.id] === "number"
  ).length;

  const avgScore = useMemo(() => {
    const scored = attempts.filter(
      (a) => a.status === "completed" && typeof a.score_percentage === "number"
    );
    if (scored.length === 0) return null;
    return Math.round(
      scored.reduce((sum, a) => sum + (a.score_percentage ?? 0), 0) /
        scored.length
    );
  }, [attempts]);

  const filteredReviewQuestions = useMemo(() => {
    if (!activeAttempt || activeAttempt.status !== "completed") return [];
    return activeAttempt.questions
      .map((q, idx) => ({ q, idx }))
      .filter(({ q }) => {
        if (reviewFilter === "all") return true;
        const chosen = activeAttempt.selected_answers?.[q.id];
        const isCorrect =
          typeof chosen === "number" && chosen === q.correctIndex;
        return reviewFilter === "correct" ? isCorrect : !isCorrect;
      });
  }, [activeAttempt, reviewFilter]);

  return (
    <div className="space-y-6">
      {/* Auth & Environment Notices */}
      {!user.isAuthenticated && (
        <div className="flex flex-col gap-3 rounded-xl border border-blue-200 bg-electric-50/80 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <Info className="h-5 w-5 text-electric-500 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-navy-900">
                Sign in to launch timed Engineering Mock Tests
              </p>
              <p className="mt-0.5 text-xs text-slate-600">
                Authenticated accounts save test attempts, topic accuracy
                diagnostics, and Gemini study plans to Supabase.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Button variant="outline" size="sm" asChild>
              <Link href="/login">Sign in</Link>
            </Button>
            <Button variant="electric" size="sm" asChild>
              <Link href="/signup">Create Account</Link>
            </Button>
          </div>
        </div>
      )}

      {user.isAuthenticated && !geminiConfigured && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4">
          <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-semibold text-amber-900">
              GEMINI_API_KEY is not configured on the server
            </p>
            <p className="mt-0.5 text-xs text-amber-800">
              Add a valid Gemini API key in environment variables to generate
              branch-specific mock tests.
            </p>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <Badge variant="success" className="font-mono">
              Phase 5 • Live
            </Badge>
            <span className="text-xs font-medium text-slate-500">
              Module 04 • Timed Placement &amp; Core Assessments
            </span>
          </div>
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-navy-900">
            Engineering Mock Tests
          </h2>
          <p className="mt-1 text-sm text-slate-600 max-w-2xl">
            Practice timed branch syllabus, quantitative aptitude, and full
            campus placement assessments with per-topic accuracy and AI study
            prescriptions.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {avgScore !== null && (
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-right">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Test Avg
              </p>
              <p className="text-base font-bold font-mono text-navy-900">
                {avgScore}%
              </p>
            </div>
          )}
          <Button
            variant={showSetup ? "outline" : "electric"}
            onClick={() => setShowSetup((prev) => !prev)}
          >
            <Play className="h-4 w-4" />
            {showSetup ? "View Active Attempt" : "New Mock Test"}
          </Button>
        </div>
      </div>

      {/* Main Layout */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left/Main Workspace */}
        <div className="lg:col-span-8 space-y-6">
          {showSetup || !activeAttempt ? (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <ClipboardCheck className="h-5 w-5 text-electric-500" />
                  Configure Timed Assessment
                </CardTitle>
                <CardDescription>
                  Gemini builds fresh placement-grade MCQs calibrated to your
                  engineering branch and difficulty level.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleStartTest} className="space-y-5">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="test-branch">Engineering Branch</Label>
                      <Select value={branchId} onValueChange={setBranchId}>
                        <SelectTrigger id="test-branch">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {ENGINEERING_BRANCHES.map((b) => (
                            <SelectItem key={b.id} value={b.id}>
                              {b.code} — {b.shortName}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="test-difficulty">Difficulty Tier</Label>
                      <Select
                        value={difficulty}
                        onValueChange={(v) =>
                          setDifficulty(v as MockTestDifficulty)
                        }
                      >
                        <SelectTrigger id="test-difficulty">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {DIFFICULTIES.map((d) => (
                            <SelectItem key={d.id} value={d.id}>
                              {d.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  {/* Test Track Selector */}
                  <div className="space-y-2">
                    <Label>Assessment Track</Label>
                    <div className="grid gap-2.5 sm:grid-cols-2">
                      {TEST_CATEGORIES.map((cat) => {
                        const selected = testCategory === cat.id;
                        return (
                          <button
                            key={cat.id}
                            type="button"
                            onClick={() => setTestCategory(cat.id)}
                            className={`rounded-xl border p-3.5 text-left transition-all ${
                              selected
                                ? "border-electric-500 bg-electric-50/70 ring-1 ring-electric-500"
                                : "border-slate-200 bg-white hover:border-slate-300"
                            }`}
                          >
                            <p className="text-sm font-bold text-navy-900">
                              {cat.label}
                            </p>
                            <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                              {cat.description}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="test-length">Test Length &amp; Timer</Label>
                      <Select
                        value={questionCount}
                        onValueChange={setQuestionCount}
                      >
                        <SelectTrigger id="test-length">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="5">
                            5 Questions • 8 Minutes (Quick Drill)
                          </SelectItem>
                          <SelectItem value="10">
                            10 Questions • 15 Minutes (Standard)
                          </SelectItem>
                          <SelectItem value="15">
                            15 Questions • 23 Minutes (Full Sprint)
                          </SelectItem>
                          <SelectItem value="20">
                            20 Questions • 30 Minutes (Extended Test)
                          </SelectItem>
                          <SelectItem value="25">
                            25 Questions • 38 Minutes (Placement Round)
                          </SelectItem>
                          <SelectItem value="30">
                            30 Questions • 45 Minutes (Full Mock Exam)
                          </SelectItem>
                          <SelectItem value="custom">
                            Custom Question Count &amp; Timer...
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="test-focus">
                        Specific Topic Focus (Optional)
                      </Label>
                      <input
                        id="test-focus"
                        type="text"
                        value={topicFocus}
                        onChange={(e) => setTopicFocus(e.target.value)}
                        placeholder={`e.g. ${activeBranch.coreSubjects[0]}`}
                        maxLength={120}
                        className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-navy-900 placeholder:text-slate-400 focus:border-electric-500 focus:outline-none focus:ring-2 focus:ring-electric-500/20"
                      />
                    </div>
                  </div>

                  {/* Custom Question Count & Optional Timer Controls */}
                  {questionCount === "custom" ? (
                    <div className="grid gap-4 rounded-xl border border-electric-500/30 bg-electric-50/40 p-4 sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <Label htmlFor="custom-q-count">
                          Enter Number of Questions (3–30)
                        </Label>
                        <input
                          id="custom-q-count"
                          type="number"
                          min={3}
                          max={30}
                          value={customQuestionCount}
                          onChange={(e) => setCustomQuestionCount(e.target.value)}
                          placeholder="e.g. 12 or 18"
                          className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-navy-900 focus:border-electric-500 focus:outline-none focus:ring-2 focus:ring-electric-500/20"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="custom-duration">
                          Custom Timer in Minutes (Optional, 3–90)
                        </Label>
                        <input
                          id="custom-duration"
                          type="number"
                          min={3}
                          max={90}
                          value={customDurationMinutes}
                          onChange={(e) => setCustomDurationMinutes(e.target.value)}
                          placeholder="Auto (~1.5 min/question)"
                          className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-navy-900 focus:border-electric-500 focus:outline-none focus:ring-2 focus:ring-electric-500/20"
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center gap-3">
                      <label className="text-xs font-medium text-slate-600">
                        Custom Timer Override (optional, min):
                      </label>
                      <input
                        type="number"
                        min={3}
                        max={90}
                        value={customDurationMinutes}
                        onChange={(e) => setCustomDurationMinutes(e.target.value)}
                        placeholder="Auto"
                        className="h-8 w-24 rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-navy-900 focus:border-electric-500 focus:outline-none"
                      />
                    </div>
                  )}

                  {/* Quick Subject Chips */}
                  <div className="space-y-1.5">
                    <p className="text-xs font-medium text-slate-500">
                      Quick-fill {activeBranch.code} core subject focus:
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {activeBranch.coreSubjects.map((subj) => (
                        <button
                          key={subj}
                          type="button"
                          onClick={() => setTopicFocus(subj)}
                          className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-electric-500 hover:bg-electric-50 hover:text-navy-900 transition-colors"
                        >
                          {subj}
                        </button>
                      ))}
                    </div>
                  </div>

                  {errorMessage && (
                    <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800">
                      {errorMessage}
                    </div>
                  )}

                  <Button
                    type="submit"
                    variant="electric"
                    className="w-full sm:w-auto"
                    disabled={
                      !user.isAuthenticated || !geminiConfigured || isStarting
                    }
                  >
                    <Sparkles className="h-4 w-4" />
                    {isStarting
                      ? "Generating Timed Assessment..."
                      : "Start Timed Mock Test"}
                  </Button>
                </form>
              </CardContent>
            </Card>
          ) : activeAttempt.status === "in_progress" ? (
            /* ACTIVE EXAM RUNNER */
            <div className="space-y-4">
              {/* Sticky Exam Control Bar */}
              <Card className="border-navy-900/15 bg-navy-900 text-white">
                <CardContent className="flex flex-wrap items-center justify-between gap-4 py-4">
                  <div>
                    <p className="text-xs font-mono uppercase tracking-wider text-electric-400">
                      Live Timed Exam
                    </p>
                    <h3 className="text-sm font-bold sm:text-base">
                      {activeAttempt.title}
                    </h3>
                  </div>

                  <div className="flex items-center gap-3">
                    <div
                      className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-mono text-sm font-bold ${
                        secondsLeft <= 120
                          ? "border-amber-400/50 bg-amber-500/20 text-amber-300"
                          : "border-white/15 bg-white/10 text-white"
                      }`}
                    >
                      <Clock className="h-4 w-4" />
                      {formatTimer(secondsLeft)}
                    </div>

                    <div className="hidden sm:block text-xs text-slate-300 font-mono">
                      {answeredCount}/{questions.length} answered
                    </div>

                    <Button
                      variant="electric"
                      size="sm"
                      onClick={() => void handleSubmitTest()}
                      disabled={isSubmitting}
                    >
                      {isSubmitting ? "Grading..." : "Submit Test"}
                    </Button>
                  </div>
                </CardContent>
              </Card>

              {errorMessage && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800">
                  {errorMessage}
                </div>
              )}

              {/* Active Question Card */}
              {currentQuestion ? (
                <Card>
                  <CardHeader className="border-b border-slate-100 pb-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Badge variant="electric" className="font-mono">
                          Question {currentIndex + 1} of {questions.length}
                        </Badge>
                        <Badge variant="secondary">
                          {currentQuestion.topic}
                        </Badge>
                      </div>

                      <Button
                        type="button"
                        variant={
                          flaggedIds[currentQuestion.id] ? "secondary" : "ghost"
                        }
                        size="sm"
                        onClick={() =>
                          setFlaggedIds((prev) => ({
                            ...prev,
                            [currentQuestion.id]: !prev[currentQuestion.id],
                          }))
                        }
                      >
                        <Flag
                          className={`h-3.5 w-3.5 ${
                            flaggedIds[currentQuestion.id]
                              ? "text-amber-600 fill-amber-500"
                              : "text-slate-500"
                          }`}
                        />
                        {flaggedIds[currentQuestion.id]
                          ? "Flagged"
                          : "Flag for Review"}
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-5 pt-5">
                    <p className="text-base font-semibold leading-relaxed text-navy-900">
                      {currentQuestion.prompt}
                    </p>

                    <div className="space-y-2.5">
                      {currentQuestion.options.map((opt, optIdx) => {
                        const isSelected =
                          selectedAnswers[currentQuestion.id] === optIdx;
                        const letter = String.fromCharCode(65 + optIdx);

                        return (
                          <button
                            key={optIdx}
                            type="button"
                            onClick={() =>
                              void handleSelectOption(
                                currentQuestion.id,
                                optIdx
                              )
                            }
                            className={`flex w-full items-start gap-3 rounded-xl border p-3.5 text-left transition-all ${
                              isSelected
                                ? "border-electric-500 bg-electric-50/80 ring-1 ring-electric-500"
                                : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/60"
                            }`}
                          >
                            <span
                              className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md font-mono text-xs font-bold ${
                                isSelected
                                  ? "bg-electric-500 text-white"
                                  : "bg-slate-100 text-slate-700"
                              }`}
                            >
                              {letter}
                            </span>
                            <span className="text-sm text-navy-900 leading-relaxed">
                              {opt}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    {/* Question Navigation Footer */}
                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={currentIndex === 0}
                        onClick={() =>
                          setCurrentIndex((prev) => Math.max(0, prev - 1))
                        }
                      >
                        <ChevronLeft className="h-4 w-4" />
                        Previous
                      </Button>

                      <div className="flex items-center gap-2">
                        {currentIndex < questions.length - 1 ? (
                          <Button
                            type="button"
                            variant="electric"
                            size="sm"
                            onClick={() =>
                              setCurrentIndex((prev) =>
                                Math.min(questions.length - 1, prev + 1)
                              )
                            }
                          >
                            Next Question
                            <ChevronRight className="h-4 w-4" />
                          </Button>
                        ) : (
                          <Button
                            type="button"
                            variant="electric"
                            size="sm"
                            disabled={isSubmitting}
                            onClick={() => void handleSubmitTest()}
                          >
                            <CheckCircle2 className="h-4 w-4" />
                            {isSubmitting
                              ? "Grading Assessment..."
                              : "Finish & Grade Test"}
                          </Button>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ) : null}

              {/* Question Palette */}
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm">Question Navigator</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap gap-2">
                    {questions.map((q, idx) => {
                      const isCurrent = idx === currentIndex;
                      const isAnswered =
                        typeof selectedAnswers[q.id] === "number";
                      const isFlagged = Boolean(flaggedIds[q.id]);

                      return (
                        <button
                          key={q.id}
                          type="button"
                          onClick={() => setCurrentIndex(idx)}
                          className={`relative flex h-9 w-9 items-center justify-center rounded-lg border font-mono text-xs font-bold transition-all ${
                            isCurrent
                              ? "border-electric-500 bg-electric-500 text-white shadow-xs"
                              : isAnswered
                                ? "border-emerald-300 bg-emerald-50 text-emerald-800"
                                : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                          }`}
                        >
                          {idx + 1}
                          {isFlagged && (
                            <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-amber-500 ring-2 ring-white" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            </div>
          ) : (
            /* COMPLETED DIAGNOSTIC REPORT & SOLUTION REVIEW */
            <div className="space-y-6">
              {/* Score KPI Row */}
              <div className="grid gap-4 sm:grid-cols-3">
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between pb-2">
                    <CardDescription className="text-xs font-semibold uppercase tracking-wider">
                      Final Score
                    </CardDescription>
                    <Target className="h-4 w-4 text-electric-500" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold font-mono text-navy-900">
                      {activeAttempt.score_percentage ?? 0}%
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      {activeAttempt.correct_count ?? 0} of{" "}
                      {activeAttempt.question_count} correct
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="flex flex-row items-center justify-between pb-2">
                    <CardDescription className="text-xs font-semibold uppercase tracking-wider">
                      Pace &amp; Timing
                    </CardDescription>
                    <Clock className="h-4 w-4 text-electric-500" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold font-mono text-navy-900">
                      {formatTimer(activeAttempt.time_spent_seconds ?? 0)}
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      ~
                      {Math.round(
                        (activeAttempt.time_spent_seconds ?? 0) /
                          Math.max(1, activeAttempt.question_count)
                      )}
                      s avg per question
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="flex flex-row items-center justify-between pb-2">
                    <CardDescription className="text-xs font-semibold uppercase tracking-wider">
                      Readiness Band
                    </CardDescription>
                    <Award className="h-4 w-4 text-electric-500" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-lg font-bold text-navy-900">
                      {(activeAttempt.score_percentage ?? 0) >= 75
                        ? "Placement Strong"
                        : (activeAttempt.score_percentage ?? 0) >= 50
                          ? "Developing"
                          : "Needs Revision"}
                    </div>
                    <p className="mt-1 text-xs text-slate-500 capitalize">
                      {activeAttempt.difficulty.replace("_", " ")} tier
                    </p>
                  </CardContent>
                </Card>
              </div>

              {/* AI Study Prescription */}
              {activeAttempt.ai_study_plan && (
                <Card className="border-blue-200/80 bg-electric-50/40">
                  <CardHeader className="pb-2">
                    <CardTitle className="flex items-center gap-2 text-base">
                      <Sparkles className="h-4 w-4 text-electric-500" />
                      AI Study Diagnostic &amp; Next Actions
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm leading-relaxed text-navy-900">
                      {activeAttempt.ai_study_plan}
                    </p>
                  </CardContent>
                </Card>
              )}

              {/* Topic Accuracy Breakdown */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <BarChart3 className="h-4 w-4 text-electric-500" />
                    Topic Accuracy Breakdown
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3.5">
                  {activeAttempt.topic_breakdown.map((item) => (
                    <div key={item.topic} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs font-semibold">
                        <span className="text-navy-900">{item.topic}</span>
                        <span className="font-mono text-slate-600">
                          {item.correct}/{item.total} ({item.accuracy}%)
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className={`h-full rounded-full transition-all ${
                            item.accuracy >= 75
                              ? "bg-emerald-500"
                              : item.accuracy >= 50
                                ? "bg-electric-500"
                                : "bg-amber-500"
                          }`}
                          style={{ width: `${item.accuracy}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>

              {/* Question-by-Question Review */}
              <Card>
                <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <CardTitle className="flex items-center gap-2 text-base">
                      <BookOpen className="h-4 w-4 text-electric-500" />
                      Solution Review
                    </CardTitle>
                    <CardDescription>
                      Inspect your chosen answers alongside verified
                      explanations.
                    </CardDescription>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {(["all", "wrong", "correct"] as const).map((filter) => (
                      <Button
                        key={filter}
                        size="sm"
                        variant={
                          reviewFilter === filter ? "electric" : "outline"
                        }
                        onClick={() => setReviewFilter(filter)}
                        className="capitalize text-xs"
                      >
                        {filter === "wrong" ? "Incorrect" : filter}
                      </Button>
                    ))}
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  {filteredReviewQuestions.length === 0 ? (
                    <p className="text-xs text-slate-500 py-4 text-center">
                      No questions match the selected filter.
                    </p>
                  ) : (
                    filteredReviewQuestions.map(({ q, idx }) => {
                      const chosen = activeAttempt.selected_answers?.[q.id];
                      const isCorrect =
                        typeof chosen === "number" &&
                        chosen === q.correctIndex;

                      return (
                        <div
                          key={q.id}
                          className={`rounded-xl border p-4 space-y-3 ${
                            isCorrect
                              ? "border-emerald-200 bg-emerald-50/30"
                              : "border-rose-200 bg-rose-50/30"
                          }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              {isCorrect ? (
                                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                              ) : (
                                <XCircle className="h-4 w-4 text-rose-600 shrink-0" />
                              )}
                              <span className="font-mono text-xs font-bold text-navy-900">
                                Question {idx + 1}
                              </span>
                              <Badge variant="secondary">{q.topic}</Badge>
                            </div>
                            <Badge
                              variant={isCorrect ? "success" : "warning"}
                              className={
                                isCorrect
                                  ? "text-[11px]"
                                  : "border-rose-200 bg-rose-100 text-rose-800 text-[11px]"
                              }
                            >
                              {isCorrect
                                ? "Correct"
                                : chosen === undefined
                                  ? "Unanswered"
                                  : "Incorrect"}
                            </Badge>
                          </div>

                          <p className="text-sm font-semibold text-navy-900 leading-relaxed">
                            {q.prompt}
                          </p>

                          <div className="grid gap-1.5 sm:grid-cols-2">
                            {q.options.map((opt, oIdx) => {
                              const isAnswerKey = q.correctIndex === oIdx;
                              const isStudentPick = chosen === oIdx;

                              return (
                                <div
                                  key={oIdx}
                                  className={`rounded-lg border px-3 py-2 text-xs ${
                                    isAnswerKey
                                      ? "border-emerald-300 bg-emerald-50 font-semibold text-emerald-900"
                                      : isStudentPick
                                        ? "border-rose-300 bg-rose-50 font-medium text-rose-900"
                                        : "border-slate-200 bg-white text-slate-600"
                                  }`}
                                >
                                  <span className="font-mono font-bold mr-1.5">
                                    {String.fromCharCode(65 + oIdx)}.
                                  </span>
                                  {opt}
                                </div>
                              );
                            })}
                          </div>

                          {q.explanation && (
                            <p className="rounded-lg bg-white/90 border border-slate-200/80 p-3 text-xs leading-relaxed text-slate-700">
                              <span className="font-semibold text-navy-900">
                                Explanation:{" "}
                              </span>
                              {q.explanation}
                            </p>
                          )}
                        </div>
                      );
                    })
                  )}
                </CardContent>
              </Card>
            </div>
          )}
        </div>

        {/* Right Column: Recent Attempts History */}
        <div className="lg:col-span-4 space-y-6">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="text-base">Saved Test History</CardTitle>
                <Badge variant="secondary" className="font-mono">
                  {attempts.length}
                </Badge>
              </div>
              <CardDescription>
                Resume in-progress tests or review past topic diagnostics.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {attempts.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-6 text-center">
                  <ClipboardCheck className="mx-auto h-7 w-7 text-slate-400 mb-2" />
                  <p className="text-xs font-semibold text-navy-900">
                    No mock tests attempted yet
                  </p>
                  <p className="mt-1 text-[11px] text-slate-500">
                    Generate your first branch or aptitude mock test on the
                    left.
                  </p>
                </div>
              ) : (
                attempts.map((attempt) => {
                  const isActive =
                    activeAttempt?.id === attempt.id && !showSetup;
                  return (
                    <div
                      key={attempt.id}
                      className={`rounded-xl border p-3 transition-all ${
                        isActive
                          ? "border-electric-500 bg-electric-50/60"
                          : "border-slate-200 bg-white hover:border-slate-300"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            loadAttemptIntoState(attempt);
                            setShowSetup(false);
                          }}
                          className="min-w-0 flex-1 text-left"
                        >
                          <p className="text-xs font-bold text-navy-900 truncate">
                            {attempt.title}
                          </p>
                          <p className="mt-1 text-[11px] text-slate-500">
                            {attempt.question_count} Qs •{" "}
                            {new Date(attempt.created_at).toLocaleDateString()}
                          </p>
                        </button>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <Badge
                            variant={
                              attempt.status === "completed"
                                ? "electric"
                                : "secondary"
                            }
                            className="font-mono text-[11px]"
                          >
                            {attempt.status === "completed"
                              ? `${attempt.score_percentage ?? 0}%`
                              : "Live"}
                          </Badge>
                          <button
                            type="button"
                            aria-label="Delete attempt"
                            disabled={deletingId === attempt.id}
                            onClick={() => void handleDeleteAttempt(attempt.id)}
                            className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition-colors"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}

              {attempts.length > 0 && !showSetup && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="w-full mt-2"
                  onClick={() => setShowSetup(true)}
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Configure New Assessment
                </Button>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
