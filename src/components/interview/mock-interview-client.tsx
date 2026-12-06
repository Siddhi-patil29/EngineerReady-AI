"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  FileText,
  History,
  Info,
  Loader2,
  Play,
  Plus,
  Send,
  Sparkles,
  Trash2,
  Video,
} from "lucide-react";
import { resolveBranch } from "@/data/branches";
import { BranchSelect } from "@/components/shared/branch-select";
import type {
  InterviewDifficulty,
  InterviewTurn,
  InterviewType,
} from "@/lib/gemini/interview";
import type { DashboardUserSummary } from "@/components/dashboard/topbar";
import type { SavedResumeSummary } from "@/lib/resume/format-context";
import { VideoInterviewStage } from "@/components/interview/video-interview-stage";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

export interface MockInterviewRecord {
  id: string;
  engineering_branch: string;
  interview_type: InterviewType;
  difficulty: InterviewDifficulty;
  target_role: string;
  status: "in_progress" | "completed";
  total_questions: number;
  current_question_index: number;
  transcript: InterviewTurn[];
  custom_questions?: string[];
  technical_score: number | null;
  problem_solving_score: number | null;
  communication_score: number | null;
  overall_score: number | null;
  hire_readiness: string | null;
  strengths: string[];
  gaps: string[];
  final_summary: string | null;
  model_used: string;
  created_at: string;
  completed_at: string | null;
}

interface MockInterviewClientProps {
  user: DashboardUserSummary;
  geminiConfigured: boolean;
  initialInterviews: MockInterviewRecord[];
  savedResumes?: SavedResumeSummary[];
}

const ROUND_LABELS: Record<InterviewType, string> = {
  mixed: "Mixed Panel (Tech + Behavioral)",
  technical: "Technical & System Design",
  core_fundamentals: "Core Branch Fundamentals",
  hr_behavioral: "HR & Behavioral (STAR)",
};

const LEVEL_LABELS: Record<InterviewDifficulty, string> = {
  internship: "Internship",
  entry_level: "Entry-Level / Fresher",
  advanced: "Advanced / Core R&D",
};

export function MockInterviewClient({
  user,
  geminiConfigured,
  initialInterviews,
  savedResumes = [],
}: MockInterviewClientProps) {
  const router = useRouter();
  const initialBranchObj = resolveBranch(user.branchId);
  const defaultBranch = initialBranchObj.id;

  const [branchId, setBranchId] = useState(defaultBranch);
  const [interviewType, setInterviewType] = useState<InterviewType>("mixed");
  const [difficulty, setDifficulty] =
    useState<InterviewDifficulty>("entry_level");
  const [targetRole, setTargetRole] = useState(
    user.targetRole || initialBranchObj.targetRoles[0] || "Graduate Engineer"
  );
  const [totalQuestions, setTotalQuestions] = useState("4");
  const [selectedResumeId, setSelectedResumeId] = useState<string>("none");
  const [useCustomQuestions, setUseCustomQuestions] = useState(false);
  const [customQuestions, setCustomQuestions] = useState<string[]>([""]);
  const [onlyCustomQuestions, setOnlyCustomQuestions] = useState(false);

  const [interviews, setInterviews] =
    useState<MockInterviewRecord[]>(initialInterviews);
  const [activeInterview, setActiveInterview] =
    useState<MockInterviewRecord | null>(initialInterviews[0] ?? null);
  const [showSetup, setShowSetup] = useState(initialInterviews.length === 0);

  const [answerText, setAnswerText] = useState("");
  const [isStarting, setIsStarting] = useState(false);
  const [isSubmittingAnswer, setIsSubmittingAnswer] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [dictationError, setDictationError] = useState<string | null>(null);
  const [voiceConsent, setVoiceConsent] = useState(false);

  function handleBranchChange(nextId: string) {
    setBranchId(nextId);
    const branch = resolveBranch(nextId);
    if (!user.targetRole) {
      setTargetRole(branch.targetRoles[0] ?? "Graduate Engineer");
    }
  }

  async function handleStartInterview(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isStarting) return;
    setErrorMessage(null);

    if (!user.isAuthenticated) {
      setErrorMessage("Please sign in to start and save a mock interview.");
      return;
    }

    if (!geminiConfigured) {
      setErrorMessage("Configure GEMINI_API_KEY in your environment to launch AI interviews.");
      return;
    }

    if (targetRole.trim().length < 2) {
      setErrorMessage("Please enter a valid target role before starting.");
      return;
    }

    setIsStarting(true);
    try {
      const cleanedCustomQuestions = useCustomQuestions
        ? customQuestions.map((q) => q.trim()).filter(Boolean).slice(0, 5)
        : [];
      const res = await fetch("/api/mock-interview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "start",
          engineeringBranch: branchId,
          interviewType,
          difficulty,
          targetRole: targetRole.trim() || "Graduate Engineer",
          totalQuestions: Number(totalQuestions),
          resumeId: selectedResumeId !== "none" ? selectedResumeId : undefined,
          customQuestions: cleanedCustomQuestions,
          onlyCustomQuestions:
            useCustomQuestions &&
            onlyCustomQuestions &&
            cleanedCustomQuestions.length > 0,
        }),
      });

      const payload = (await res.json()) as {
        interview?: MockInterviewRecord;
        error?: string;
      };

      if (!res.ok || !payload.interview) {
        setErrorMessage(payload.error ?? "Could not start mock interview.");
        return;
      }

      setInterviews((prev) => [payload.interview!, ...prev]);
      setActiveInterview(payload.interview);
      setShowSetup(false);
      setAnswerText("");
      router.refresh();
    } catch {
      setErrorMessage("Network error while starting interview.");
    } finally {
      setIsStarting(false);
    }
  }

  async function handleSubmitAnswer(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmittingAnswer || !activeInterview) return;
    setErrorMessage(null);
    setDictationError(null);

    if (answerText.trim().length < 20) {
      setErrorMessage(
        "Please provide at least 20 characters so the interviewer can evaluate your answer."
      );
      return;
    }

    setIsSubmittingAnswer(true);
    try {
      const res = await fetch("/api/mock-interview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "answer",
          interviewId: activeInterview.id,
          answer: answerText.trim(),
        }),
      });

      const payload = (await res.json()) as {
        interview?: MockInterviewRecord;
        error?: string;
      };

      if (!res.ok || !payload.interview) {
        setErrorMessage(payload.error ?? "Failed to submit answer.");
        return;
      }

      setActiveInterview(payload.interview);
      setInterviews((prev) =>
        prev.map((item) =>
          item.id === payload.interview!.id ? payload.interview! : item
        )
      );
      setAnswerText("");
      router.refresh();
    } catch {
      setErrorMessage("Network error while evaluating your answer.");
    } finally {
      setIsSubmittingAnswer(false);
    }
  }

  async function handleDeleteInterview(id: string) {
    setDeletingId(id);
    setErrorMessage(null);
    try {
      const res = await fetch(
        `/api/mock-interview?id=${encodeURIComponent(id)}`,
        { method: "DELETE" }
      );
      if (!res.ok) {
        setErrorMessage("Failed to delete interview session.");
        return;
      }
      setInterviews((prev) => {
        const next = prev.filter((item) => item.id !== id);
        if (activeInterview?.id === id) {
          setActiveInterview(next[0] ?? null);
          if (next.length === 0) setShowSetup(true);
        }
        return next;
      });
      router.refresh();
    } catch {
      setErrorMessage("Network error while deleting interview.");
    } finally {
      setDeletingId(null);
    }
  }

  const currentTurn =
    activeInterview && activeInterview.transcript.length > 0
      ? activeInterview.transcript[activeInterview.transcript.length - 1]
      : null;

  const answeredTurns = activeInterview
    ? activeInterview.transcript.filter((t) => Boolean(t.answer))
    : [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="success" className="font-mono">
              Module 02 • Available
            </Badge>
            <Badge variant={geminiConfigured ? "success" : "warning"}>
              {geminiConfigured ? "Gemini Interviewer Ready" : "Gemini Key Needed"}
            </Badge>
          </div>
          <h2 className="text-2xl font-bold tracking-tight text-navy-900">
            AI Mock Interview
          </h2>
          <p className="text-sm text-slate-600 max-w-2xl">
            Multi-turn technical, core-engineering, and behavioral interviews
            with adaptive follow-up probes and hire-readiness scorecards.
          </p>
        </div>

        <Button
          variant="electric"
          size="sm"
          onClick={() => {
            setShowSetup((prev) => !prev);
            setErrorMessage(null);
          }}
        >
          <Plus className="h-4 w-4" />
          {showSetup && activeInterview ? "Back to Active Session" : "New Interview"}
        </Button>
      </div>

      {/* Auth Banner */}
      {!user.isAuthenticated && (
        <div className="flex flex-col gap-3 rounded-xl border border-blue-200 bg-electric-50 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5 text-xs text-navy-900">
            <Info className="h-4 w-4 text-electric-500 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">Sign in to run AI Mock Interviews</p>
              <p className="mt-0.5 text-slate-600">
                Each multi-turn interview transcript and final scorecard is
                stored privately in your Supabase account.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Button variant="outline" size="sm" asChild>
              <Link href="/login">Sign In</Link>
            </Button>
            <Button variant="electric" size="sm" asChild>
              <Link href="/signup">Create Account</Link>
            </Button>
          </div>
        </div>
      )}

      {/* Main Grid */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left / Main Column */}
        <div className="lg:col-span-8 space-y-6">
          {showSetup || !activeInterview ? (
            <Card>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <Video className="h-4 w-4 text-electric-500" />
                  <CardTitle className="text-lg">
                    Configure Mock Interview Round
                  </CardTitle>
                </div>
                <CardDescription>
                  Select your engineering branch, target role, round format, and
                  difficulty level.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleStartInterview} className="space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="int-branch">Engineering Branch</Label>
                      <BranchSelect
                        id="int-branch"
                        value={branchId}
                        onValueChange={handleBranchChange}
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="int-role">Target Job Role</Label>
                      <Input
                        id="int-role"
                        value={targetRole}
                        onChange={(e) => setTargetRole(e.target.value)}
                        placeholder="e.g. Embedded Systems Engineer"
                        maxLength={120}
                        required
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="int-type">Interview Round Type</Label>
                      <Select
                        value={interviewType}
                        onValueChange={(v) =>
                          setInterviewType(v as InterviewType)
                        }
                      >
                        <SelectTrigger id="int-type">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="mixed">
                            {ROUND_LABELS.mixed}
                          </SelectItem>
                          <SelectItem value="technical">
                            {ROUND_LABELS.technical}
                          </SelectItem>
                          <SelectItem value="core_fundamentals">
                            {ROUND_LABELS.core_fundamentals}
                          </SelectItem>
                          <SelectItem value="hr_behavioral">
                            {ROUND_LABELS.hr_behavioral}
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="int-difficulty">Difficulty Level</Label>
                      <Select
                        value={difficulty}
                        onValueChange={(v) =>
                          setDifficulty(v as InterviewDifficulty)
                        }
                      >
                        <SelectTrigger id="int-difficulty">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="internship">
                            {LEVEL_LABELS.internship}
                          </SelectItem>
                          <SelectItem value="entry_level">
                            {LEVEL_LABELS.entry_level}
                          </SelectItem>
                          <SelectItem value="advanced">
                            {LEVEL_LABELS.advanced}
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="int-count">Number of Questions</Label>
                      <Select
                        value={totalQuestions}
                        onValueChange={setTotalQuestions}
                        disabled={useCustomQuestions && onlyCustomQuestions}
                      >
                        <SelectTrigger id="int-count">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="3">3 Questions (Quick Sprint)</SelectItem>
                          <SelectItem value="4">4 Questions (Standard)</SelectItem>
                          <SelectItem value="5">5 Questions (Full Panel)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="int-resume" className="flex items-center gap-1.5">
                        <FileText className="h-3.5 w-3.5 text-electric-500" />
                        Resume-Based Questions (Optional)
                      </Label>
                      {savedResumes.length > 0 ? (
                        <Select
                          value={selectedResumeId}
                          onValueChange={setSelectedResumeId}
                        >
                          <SelectTrigger id="int-resume">
                            <SelectValue placeholder="Standard branch interview" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="none">
                              Standard Branch Questions Only
                            </SelectItem>
                            {savedResumes.map((r) => (
                              <SelectItem key={r.id} value={r.id}>
                                Base on CV: {r.title}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      ) : (
                        <div className="flex h-10 items-center justify-between rounded-lg border border-dashed border-slate-200 bg-slate-50 px-3 text-xs text-slate-500">
                          <span>No saved resume yet</span>
                          <Link
                            href="/dashboard/resume-builder"
                            className="font-semibold text-electric-500 hover:underline"
                          >
                            Add Resume →
                          </Link>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Self-Practice Custom Questions */}
                  <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label className="flex items-center gap-2.5 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={useCustomQuestions}
                          onChange={(e) => setUseCustomQuestions(e.target.checked)}
                          className="h-4 w-4 rounded border-slate-300 text-electric-500 focus:ring-electric-500"
                        />
                        <span className="text-sm font-semibold text-navy-900">
                          Add Self-Practice Questions
                        </span>
                      </label>
                      <span className="text-xs text-slate-500">
                        Up to 5 custom questions evaluated by AI
                      </span>
                    </div>

                    {useCustomQuestions && (
                      <div className="space-y-3 pt-1">
                        <div className="space-y-2">
                          {customQuestions.map((question, idx) => (
                            <div key={idx} className="flex items-start gap-2">
                              <span className="mt-2 w-6 shrink-0 text-xs font-mono font-semibold text-slate-500">
                                Q{idx + 1}
                              </span>
                              <textarea
                                rows={2}
                                value={question}
                                onChange={(e) => {
                                  const next = [...customQuestions];
                                  next[idx] = e.target.value;
                                  setCustomQuestions(next);
                                }}
                                placeholder={`Enter custom interview question #${idx + 1} (e.g., Explain how you resolved a production bottleneck in your final-year project)...`}
                                className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-navy-900 placeholder:text-slate-400 focus:border-electric-500 focus:outline-none focus:ring-2 focus:ring-electric-500/20"
                              />
                              {customQuestions.length > 1 && (
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  onClick={() =>
                                    setCustomQuestions((prev) =>
                                      prev.filter((_, i) => i !== idx)
                                    )
                                  }
                                  className="text-slate-500 hover:text-rose-600 shrink-0"
                                >
                                  Remove
                                </Button>
                              )}
                            </div>
                          ))}
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                          {customQuestions.length < 5 ? (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() =>
                                setCustomQuestions((prev) =>
                                  prev.length < 5 ? [...prev, ""] : prev
                                )
                              }
                            >
                              + Add Another Question
                            </Button>
                          ) : (
                            <span className="text-xs text-slate-500">
                              Maximum 5 custom questions reached
                            </span>
                          )}

                          <label className="flex items-center gap-2 cursor-pointer select-none text-xs font-medium text-slate-700">
                            <input
                              type="checkbox"
                              checked={onlyCustomQuestions}
                              onChange={(e) =>
                                setOnlyCustomQuestions(e.target.checked)
                              }
                              className="h-3.5 w-3.5 rounded border-slate-300 text-electric-500 focus:ring-electric-500"
                            />
                            Practice ONLY my custom questions (skip AI follow-up questions)
                          </label>
                        </div>
                      </div>
                    )}
                  </div>

                  {errorMessage && (
                    <div
                      role="alert"
                      className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800"
                    >
                      <AlertCircle className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />
                      <span>{errorMessage}</span>
                    </div>
                  )}

                  <Button
                    type="submit"
                    variant="electric"
                    size="lg"
                    disabled={isStarting || !user.isAuthenticated || !geminiConfigured}
                  >
                    {isStarting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Preparing Interview Room...
                      </>
                    ) : (
                      <>
                        <Play className="h-4 w-4" />
                        Start Mock Interview
                      </>
                    )}
                  </Button>
                </form>
              </CardContent>
            </Card>
          ) : activeInterview.status === "completed" ? (
            /* Completed Scorecard */
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <CardTitle className="text-lg">
                        Interview Scorecard — {activeInterview.target_role}
                      </CardTitle>
                      <CardDescription>
                        {ROUND_LABELS[activeInterview.interview_type]} •{" "}
                        {LEVEL_LABELS[activeInterview.difficulty]}
                      </CardDescription>
                    </div>
                    <Badge
                      variant={
                        activeInterview.hire_readiness === "Strong Ready"
                          ? "success"
                          : activeInterview.hire_readiness === "Ready with Polish"
                            ? "electric"
                            : "warning"
                      }
                    >
                      {activeInterview.hire_readiness ?? "Completed"}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-5">
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    <div className="rounded-xl border border-blue-200 bg-electric-50/70 p-3 text-center">
                      <p className="text-[11px] font-semibold uppercase text-blue-700">
                        Overall
                      </p>
                      <p className="mt-1 font-mono text-2xl font-bold text-navy-900">
                        {activeInterview.overall_score ?? "--"}
                      </p>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-center">
                      <p className="text-[11px] font-semibold uppercase text-slate-500">
                        Technical
                      </p>
                      <p className="mt-1 font-mono text-2xl font-bold text-navy-900">
                        {activeInterview.technical_score ?? "--"}
                      </p>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-center">
                      <p className="text-[11px] font-semibold uppercase text-slate-500">
                        Problem Solving
                      </p>
                      <p className="mt-1 font-mono text-2xl font-bold text-navy-900">
                        {activeInterview.problem_solving_score ?? "--"}
                      </p>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-center">
                      <p className="text-[11px] font-semibold uppercase text-slate-500">
                        Communication
                      </p>
                      <p className="mt-1 font-mono text-2xl font-bold text-navy-900">
                        {activeInterview.communication_score ?? "--"}
                      </p>
                    </div>
                  </div>

                  {activeInterview.final_summary && (
                    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                      <p className="text-xs font-semibold uppercase tracking-wider text-navy-900 mb-1">
                        Interviewer Summary
                      </p>
                      <p className="text-sm leading-relaxed text-slate-700">
                        {activeInterview.final_summary}
                      </p>
                    </div>
                  )}

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4">
                      <p className="text-xs font-semibold uppercase tracking-wider text-emerald-800 mb-2">
                        Strengths
                      </p>
                      <ul className="space-y-1.5">
                        {activeInterview.strengths.map((item) => (
                          <li
                            key={item}
                            className="flex items-start gap-2 text-xs text-emerald-950"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0 mt-0.5" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-4">
                      <p className="text-xs font-semibold uppercase tracking-wider text-amber-800 mb-2">
                        Gaps to Review
                      </p>
                      <ul className="space-y-1.5">
                        {activeInterview.gaps.map((item) => (
                          <li
                            key={item}
                            className="flex items-start gap-2 text-xs text-amber-950"
                          >
                            <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-amber-600 shrink-0" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Full Turn-by-Turn Transcript */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Turn-by-Turn Review</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {activeInterview.transcript.map((turn) => (
                    <div
                      key={turn.index}
                      className="rounded-xl border border-slate-200 p-4 space-y-2.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <Badge variant="secondary" className="font-mono">
                          Q{turn.index + 1} • {turn.topic}
                        </Badge>
                        {typeof turn.turnScore === "number" && (
                          <Badge variant="electric" className="font-mono">
                            Score {turn.turnScore}/100
                          </Badge>
                        )}
                      </div>
                      <p className="text-sm font-semibold text-navy-900">
                        {turn.question}
                      </p>
                      {turn.answer && (
                        <div className="rounded-lg bg-slate-50 p-3 text-xs leading-relaxed text-slate-700 border border-slate-100">
                          <strong className="text-navy-900">Your answer:</strong>{" "}
                          {turn.answer}
                        </div>
                      )}
                      {turn.turnFeedback && (
                        <p className="text-xs leading-relaxed text-slate-600">
                          <strong className="text-navy-900">Feedback:</strong>{" "}
                          {turn.turnFeedback}
                        </p>
                      )}
                    </div>
                  ))}
                </CardContent>
              </Card>
            </div>
          ) : (
            /* Active In-Progress Video Meeting Interview Room */
            <div className="space-y-5">
              {currentTurn && (
                <VideoInterviewStage
                  candidateName={user.fullName}
                  branchId={activeInterview.engineering_branch}
                  targetRole={activeInterview.target_role}
                  currentTurn={currentTurn}
                  questionNumber={activeInterview.transcript.length}
                  totalQuestions={activeInterview.total_questions}
                  isSubmitting={isSubmittingAnswer}
                  canUseVoice={user.isAuthenticated && geminiConfigured}
                  hasVoiceConsent={voiceConsent}
                  onRequestVoiceConsent={() =>
                    setDictationError(
                      "Please check the microphone & transcription consent box below before recording your answer."
                    )
                  }
                  onTranscript={(text) =>
                    setAnswerText((prev) =>
                      prev.trim() ? `${prev.trim()} ${text}` : text
                    )
                  }
                  onDictationError={setDictationError}
                />
              )}

              <Card>
                <CardContent className="pt-6 space-y-4">
                  <form onSubmit={handleSubmitAnswer} className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Label htmlFor="interview-answer">
                        Your Spoken / Typed Answer
                      </Label>
                      <span className="text-xs text-slate-500">
                        Use <strong>Dictate</strong> (Pause/Replay supported) in the video bar above or type below
                      </span>
                    </div>

                    <label className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2.5 text-xs text-slate-600 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={voiceConsent}
                        onChange={(e) => {
                          setVoiceConsent(e.target.checked);
                          if (e.target.checked) setDictationError(null);
                        }}
                        className="mt-0.5 h-3.5 w-3.5 rounded border-slate-300 text-electric-500 focus:ring-electric-500"
                      />
                      <span>
                        <strong className="text-navy-900">Microphone & audio consent:</strong>{" "}
                        I consent to recording microphone audio for replay and server-side AI speech-to-text transcription in this interview.
                      </span>
                    </label>

                    {dictationError && (
                      <div
                        role="alert"
                        className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900"
                      >
                        <AlertCircle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                        <span>{dictationError}</span>
                      </div>
                    )}

                    <textarea
                      id="interview-answer"
                      rows={5}
                      placeholder="Deliver your answer clearly with technical terms, tradeoffs, and concrete verification..."
                      value={answerText}
                      onChange={(e) => setAnswerText(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-white p-3.5 text-sm leading-relaxed text-navy-900 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric-500/25 focus-visible:border-electric-500"
                    />

                    {errorMessage && (
                      <div
                        role="alert"
                        className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800"
                      >
                        <AlertCircle className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />
                        <span>{errorMessage}</span>
                      </div>
                    )}

                    <Button
                      type="submit"
                      variant="electric"
                      size="lg"
                      className="w-full"
                      disabled={isSubmittingAnswer}
                    >
                      {isSubmittingAnswer ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          {activeInterview.transcript.length >=
                          activeInterview.total_questions
                            ? "Generating Final Scorecard..."
                            : "Evaluating & Preparing Follow-Up..."}
                        </>
                      ) : (
                        <>
                          <Send className="h-4 w-4" />
                          {activeInterview.transcript.length >=
                          activeInterview.total_questions
                            ? "Submit Final Answer & Finish"
                            : "Submit Answer & Next Question"}
                        </>
                      )}
                    </Button>
                  </form>
                </CardContent>
              </Card>

              {/* Previous Answered Turns in Current Session */}
              {answeredTurns.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">
                      Completed Turns in This Round
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {answeredTurns.map((turn) => (
                      <div
                        key={turn.index}
                        className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-navy-900">
                            Q{turn.index + 1}: {turn.topic}
                          </span>
                          <Badge variant="electric" className="font-mono text-[11px]">
                            {turn.turnScore}/100
                          </Badge>
                        </div>
                        <p className="text-xs text-slate-600 leading-relaxed">
                          {turn.turnFeedback}
                        </p>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              )}
            </div>
          )}
        </div>

        {/* Right Column: Interview History */}
        <div className="lg:col-span-4 space-y-6">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <History className="h-4 w-4 text-electric-500" />
                  <CardTitle className="text-lg">Interview History</CardTitle>
                </div>
                <Badge variant="secondary" className="font-mono text-[11px]">
                  {interviews.length} rounds
                </Badge>
              </div>
              <CardDescription>
                Resume in-progress sessions or inspect completed scorecards.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {interviews.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-6 text-center space-y-2">
                  <Sparkles className="h-7 w-7 text-slate-400 mx-auto" />
                  <p className="text-xs text-slate-500">
                    {user.isAuthenticated
                      ? "No mock interviews recorded yet. Start your first round on the left."
                      : "Sign in to save mock interviews and view your history."}
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5 max-h-[32rem] overflow-y-auto pr-1">
                  {interviews.map((item) => {
                    const selected =
                      !showSetup && activeInterview?.id === item.id;
                    return (
                      <div
                        key={item.id}
                        className={cn(
                          "flex items-center justify-between gap-2 rounded-xl border p-3 transition-colors",
                          selected
                            ? "border-electric-500 bg-electric-50/50"
                            : "border-slate-200 bg-white hover:bg-slate-50"
                        )}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setActiveInterview(item);
                            setShowSetup(false);
                            setErrorMessage(null);
                            setAnswerText("");
                          }}
                          className="min-w-0 flex-1 text-left cursor-pointer"
                        >
                          <div className="flex items-center gap-2">
                            <p className="text-xs font-bold text-navy-900 truncate">
                              {item.target_role}
                            </p>
                            <Badge
                              variant={
                                item.status === "completed"
                                  ? "success"
                                  : "electric"
                              }
                              className="text-[10px]"
                            >
                              {item.status === "completed"
                                ? `${item.overall_score ?? "--"}/100`
                                : "In Progress"}
                            </Badge>
                          </div>
                          <p className="mt-1 text-[11px] text-slate-500 font-mono truncate">
                            {ROUND_LABELS[item.interview_type].split(" ")[0]} •{" "}
                            {new Date(item.created_at).toLocaleDateString()}
                          </p>
                        </button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label={`Delete ${item.target_role} interview`}
                          disabled={deletingId === item.id}
                          onClick={() => handleDeleteInterview(item.id)}
                        >
                          {deletingId === item.id ? (
                            <Loader2 className="h-4 w-4 animate-spin text-slate-400" />
                          ) : (
                            <Trash2 className="h-4 w-4 text-slate-400 hover:text-red-600" />
                          )}
                        </Button>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
