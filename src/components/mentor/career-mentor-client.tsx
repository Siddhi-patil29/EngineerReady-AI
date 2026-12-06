"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  Briefcase,
  Compass,
  FileText,
  GraduationCap,
  Info,
  Layers,
  Loader2,
  Map as MapIcon,
  MessageSquare,
  Plus,
  Send,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { resolveBranch } from "@/data/branches";
import { BranchSelect } from "@/components/shared/branch-select";
import type { DashboardUserSummary } from "@/components/dashboard/topbar";
import type { MentorTopicMode } from "@/lib/gemini/career-mentor";
import type {
  CareerMentorContextOverview,
  CareerMentorThreadRecord,
} from "@/lib/mentor/context";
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
import { cn } from "@/lib/utils";

interface CareerMentorClientProps {
  user: DashboardUserSummary;
  geminiConfigured: boolean;
  initialThreads: CareerMentorThreadRecord[];
  initialContext: CareerMentorContextOverview;
}

const TOPIC_MODES: Array<{
  id: MentorTopicMode;
  label: string;
  shortLabel: string;
}> = [
  { id: "general", label: "General Engineering Advice", shortLabel: "General" },
  {
    id: "electives_projects",
    label: "Electives & Capstone Projects",
    shortLabel: "Electives & Projects",
  },
  {
    id: "internship_offer",
    label: "Internship / Offer Tradeoffs",
    shortLabel: "Offers & PPO",
  },
  {
    id: "higher_studies_vs_job",
    label: "GATE / MS vs Campus Job",
    shortLabel: "GATE / MS vs Job",
  },
  {
    id: "career_pivot",
    label: "Domain or Branch Pivot",
    shortLabel: "Career Pivot",
  },
];

const DECISION_STARTERS: Array<{
  title: string;
  mode: MentorTopicMode;
  prompt: string;
}> = [
  {
    title: "GATE / MS vs Campus Placement",
    mode: "higher_studies_vs_job",
    prompt:
      "Compare accepting a campus placement offer now versus preparing for GATE / MS next cycle, tailored to my branch, current readiness score, and 2-year ROI.",
  },
  {
    title: "High-ROI Electives & Capstone",
    mode: "electives_projects",
    prompt:
      "Which final-year engineering electives and capstone project architecture will maximize interview callbacks for my target role?",
  },
  {
    title: "Evaluate Startup vs MNC Offer",
    mode: "internship_offer",
    prompt:
      "Build a decision matrix comparing an early-stage engineering startup role with higher ownership versus a larger corporate/service offer.",
  },
  {
    title: "Pivot Domains Without Losing Core",
    mode: "career_pivot",
    prompt:
      "How can I transition into AI, cloud, or software roles while leveraging my existing engineering branch skills and avoiding starting from zero?",
  },
];

function formatMentorLines(content: string) {
  return content
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean);
}

export function CareerMentorClient({
  user,
  geminiConfigured,
  initialThreads,
  initialContext,
}: CareerMentorClientProps) {
  const defaultBranch = resolveBranch(user.branchId);

  const [threads, setThreads] =
    useState<CareerMentorThreadRecord[]>(initialThreads);
  const [activeThreadId, setActiveThreadId] = useState<string | null>(
    initialThreads[0]?.id ?? null
  );
  const [contextOverview, setContextOverview] =
    useState<CareerMentorContextOverview>(initialContext);

  const [branchId, setBranchId] = useState<string>(defaultBranch.id);
  const [targetRole, setTargetRole] = useState<string>(
    user.targetRole || defaultBranch.targetRoles[0] || "Graduate Engineer"
  );
  const [topicMode, setTopicMode] = useState<MentorTopicMode>("general");
  const [includeContext, setIncludeContext] = useState<boolean>(true);
  const [draftMessage, setDraftMessage] = useState<string>("");

  const [sending, setSending] = useState<boolean>(false);
  const [pinningText, setPinningText] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const activeThread =
    threads.find((t) => t.id === activeThreadId) ?? null;

  function handleSelectThread(thread: CareerMentorThreadRecord) {
    setActiveThreadId(thread.id);
    setBranchId(resolveBranch(thread.engineering_branch).id);
    setTopicMode(thread.topic_mode);
    if (thread.target_role) setTargetRole(thread.target_role);
    setErrorMessage(null);
  }

  function handleNewSession() {
    setActiveThreadId(null);
    setTopicMode("general");
    setErrorMessage(null);
  }

  async function refreshContextForBranch(nextBranchId: string) {
    if (!user.isAuthenticated) return;
    try {
      const params = new URLSearchParams({
        branchId: nextBranchId,
        targetRole: targetRole.trim(),
      });
      const res = await fetch(`/api/career-mentor?${params.toString()}`);
      if (!res.ok) return;
      const data = (await res.json()) as {
        contextOverview?: CareerMentorContextOverview;
      };
      if (data.contextOverview) {
        setContextOverview(data.contextOverview);
      }
    } catch {
      // ignore non-critical background context refresh
    }
  }

  async function sendQuestion(messageText: string, overrideMode?: MentorTopicMode) {
    const trimmed = messageText.trim();
    if (trimmed.length < 4 || sending) return;
    if (!user.isAuthenticated) {
      setErrorMessage("Please sign in to ask your AI Career Mentor.");
      return;
    }

    setSending(true);
    setErrorMessage(null);

    try {
      const res = await fetch("/api/career-mentor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "ask",
          threadId: activeThread?.id ?? undefined,
          branchId,
          targetRole: targetRole.trim(),
          topicMode: overrideMode ?? topicMode,
          includeContext,
          message: trimmed,
        }),
      });
      const data = (await res.json()) as {
        thread?: CareerMentorThreadRecord;
        error?: string;
      };
      if (!res.ok || !data.thread) {
        setErrorMessage(
          data.error || "Unable to reach AI Career Mentor right now."
        );
        return;
      }

      setDraftMessage("");
      setThreads((prev) => {
        const exists = prev.some((t) => t.id === data.thread!.id);
        if (exists) {
          return [
            data.thread!,
            ...prev.filter((t) => t.id !== data.thread!.id),
          ];
        }
        return [data.thread!, ...prev];
      });
      setActiveThreadId(data.thread.id);
    } catch {
      setErrorMessage("Network error while consulting AI Career Mentor.");
    } finally {
      setSending(false);
    }
  }

  async function handlePinToggle(takeaway: string, currentlyPinned: boolean) {
    if (!activeThread || pinningText) return;
    setPinningText(takeaway);
    try {
      const res = await fetch("/api/career-mentor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: currentlyPinned ? "remove_takeaway" : "pin_takeaway",
          threadId: activeThread.id,
          takeaway,
        }),
      });
      const data = (await res.json()) as { thread?: CareerMentorThreadRecord };
      if (res.ok && data.thread) {
        setThreads((prev) =>
          prev.map((t) => (t.id === data.thread!.id ? data.thread! : t))
        );
      }
    } finally {
      setPinningText(null);
    }
  }

  async function handleDeleteThread(id: string) {
    setDeletingId(id);
    setErrorMessage(null);
    try {
      const res = await fetch(`/api/career-mentor?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        setErrorMessage("Failed to delete conversation.");
        return;
      }
      const next = threads.filter((t) => t.id !== id);
      setThreads(next);
      if (activeThreadId === id) {
        setActiveThreadId(next[0]?.id ?? null);
      }
    } finally {
      setDeletingId(null);
    }
  }

  const latestMentorTurn = activeThread
    ? [...activeThread.messages].reverse().find((m) => m.role === "mentor") ??
      null
    : null;

  return (
    <div className="space-y-6">
      {/* Guest & Env Notices */}
      {!user.isAuthenticated && (
        <div className="flex flex-col gap-3 rounded-xl border border-blue-200 bg-electric-50/80 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <Info className="h-5 w-5 text-electric-500 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-navy-900">
                Sign in to unlock your personal AI Career Mentor
              </p>
              <p className="mt-0.5 text-xs text-slate-600">
                Your mentor reads your branch, resume skills, Analytics Readiness
                Index, and tracked job drives to give tailored, persistent career
                guidance.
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
              Add a valid Gemini API key in environment variables to enable live
              AI Career Mentor conversations.
            </p>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="electric" className="font-mono">
              Module 08 • AI Career Mentor
            </Badge>
            <Badge variant="success" className="font-mono">
              Phase 9 • Live
            </Badge>
          </div>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-navy-900">
            AI Career Mentor
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-600">
            Always-available engineering advisor grounded in your branch, resume,
            Readiness Index, and placement pipeline for electives, projects,
            offers, GATE/MS, and domain pivots.
          </p>
        </div>

        <Button
          type="button"
          variant="electric"
          onClick={handleNewSession}
          className="shrink-0"
        >
          <Plus className="h-4 w-4" />
          New Mentor Session
        </Button>
      </div>

      {/* Main Split Workspace */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Sidebar: Calibration, Live Context & Saved Threads */}
        <div className="lg:col-span-4 space-y-5">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <Compass className="h-4 w-4 text-electric-500" />
                Mentorship Context
              </CardTitle>
              <CardDescription className="text-xs">
                Calibrate your branch, role goal, and decision framework
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="mentor-branch" className="text-xs">
                  Engineering Branch
                </Label>
                <BranchSelect
                  id="mentor-branch"
                  value={branchId}
                  onValueChange={(next) => {
                    setBranchId(next);
                    const b = resolveBranch(next);
                    if (!user.targetRole) {
                      setTargetRole(b.targetRoles[0] || "Graduate Engineer");
                    }
                    void refreshContextForBranch(next);
                  }}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="mentor-role" className="text-xs">
                  Target Role / Exam Track
                </Label>
                <Input
                  id="mentor-role"
                  value={targetRole}
                  onChange={(e) => setTargetRole(e.target.value)}
                  placeholder="e.g. Backend SDE or VLSI Engineer"
                  className="text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs">Decision Focus Mode</Label>
                <div className="flex flex-wrap gap-1.5">
                  {TOPIC_MODES.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setTopicMode(m.id)}
                      className={cn(
                        "rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer",
                        topicMode === m.id
                          ? "border-navy-900 bg-navy-900 text-white"
                          : "border-slate-200 bg-slate-50 text-slate-600 hover:bg-white"
                      )}
                    >
                      {m.shortLabel}
                    </button>
                  ))}
                </div>
              </div>

              {/* Platform Awareness Box */}
              <div className="rounded-xl border border-blue-100 bg-electric-50/60 p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-navy-900 flex items-center gap-1.5">
                    <Sparkles className="h-3.5 w-3.5 text-electric-500" />
                    Live Workspace Context
                  </span>
                  <button
                    type="button"
                    onClick={() => setIncludeContext((prev) => !prev)}
                    className={cn(
                      "rounded-full px-2 py-0.5 text-[10px] font-semibold border cursor-pointer",
                      includeContext
                        ? "border-emerald-300 bg-emerald-50 text-emerald-700"
                        : "border-slate-300 bg-white text-slate-500"
                    )}
                  >
                    {includeContext ? "Synced ON" : "Synced OFF"}
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  <div className="rounded-lg bg-white px-2.5 py-1.5 border border-slate-200/80">
                    <span className="text-slate-500 block">Readiness Index</span>
                    <span className="font-mono font-bold text-navy-900">
                      {contextOverview.readinessIndex}/100
                    </span>
                  </div>
                  <div className="rounded-lg bg-white px-2.5 py-1.5 border border-slate-200/80">
                    <span className="text-slate-500 block">Latest CV ATS</span>
                    <span className="font-mono font-bold text-navy-900">
                      {contextOverview.latestAtsScore !== null
                        ? `${contextOverview.latestAtsScore}%`
                        : "None"}
                    </span>
                  </div>
                  <div className="rounded-lg bg-white px-2.5 py-1.5 border border-slate-200/80">
                    <span className="text-slate-500 block">Roadmap</span>
                    <span className="font-mono font-bold text-navy-900">
                      {contextOverview.roadmapCompletion !== null
                        ? `${contextOverview.roadmapCompletion}%`
                        : "None"}
                    </span>
                  </div>
                  <div className="rounded-lg bg-white px-2.5 py-1.5 border border-slate-200/80">
                    <span className="text-slate-500 block">Drives Tracked</span>
                    <span className="font-mono font-bold text-navy-900">
                      {contextOverview.trackedApplicationsCount}
                    </span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Pinned Takeaways */}
          {activeThread && activeThread.pinned_takeaways.length > 0 && (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-sm">
                  <BookmarkCheck className="h-4 w-4 text-emerald-600" />
                  Pinned Decisions &amp; Takeaways
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {activeThread.pinned_takeaways.map((pin) => (
                  <div
                    key={pin}
                    className="flex items-start justify-between gap-2 rounded-lg border border-emerald-200 bg-emerald-50/50 p-2.5 text-xs text-navy-900"
                  >
                    <span>{pin}</span>
                    <button
                      type="button"
                      onClick={() => void handlePinToggle(pin, true)}
                      aria-label="Remove pinned takeaway"
                      className="text-slate-400 hover:text-red-600 shrink-0 cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          {/* Saved Conversations */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <MessageSquare className="h-4 w-4 text-electric-500" />
                Saved Mentor Threads ({threads.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {threads.length === 0 ? (
                <p className="text-xs text-slate-500">
                  Start your first question on the right to save mentorship threads
                  and decision matrices.
                </p>
              ) : (
                threads.map((thread) => {
                  const isActive = activeThread?.id === thread.id;
                  return (
                    <div
                      key={thread.id}
                      className={cn(
                        "flex items-center justify-between gap-2 rounded-xl border p-3 transition-colors",
                        isActive
                          ? "border-electric-500 bg-electric-50/70"
                          : "border-slate-200 bg-slate-50/60 hover:bg-white"
                      )}
                    >
                      <button
                        type="button"
                        onClick={() => handleSelectThread(thread)}
                        className="flex-1 text-left min-w-0 cursor-pointer"
                      >
                        <p className="text-xs font-bold text-navy-900 truncate">
                          {thread.title}
                        </p>
                        <p className="mt-0.5 text-[11px] text-slate-500">
                          {thread.messages.length} msgs •{" "}
                          {new Date(thread.updated_at).toLocaleDateString()}
                        </p>
                      </button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        disabled={deletingId === thread.id}
                        onClick={() => void handleDeleteThread(thread.id)}
                        aria-label="Delete mentor thread"
                        className="text-slate-400 hover:text-red-600 shrink-0"
                      >
                        {deletingId === thread.id ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Trash2 className="h-3.5 w-3.5" />
                        )}
                      </Button>
                    </div>
                  );
                })
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right Main Column: Conversational Stage */}
        <Card className="lg:col-span-8 flex flex-col justify-between min-h-[620px]">
          <CardHeader className="border-b border-slate-100 pb-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle className="text-lg">
                  {activeThread
                    ? activeThread.title
                    : "Start a Mentorship Conversation"}
                </CardTitle>
                <CardDescription className="text-xs">
                  {activeThread
                    ? `Branch: ${resolveBranch(activeThread.engineering_branch).code} • Target: ${activeThread.target_role}`
                    : `Calibrated to ${resolveBranch(branchId).name} (${targetRole})`}
                </CardDescription>
              </div>
              <Badge variant="outline" className="font-mono text-[11px]">
                {TOPIC_MODES.find(
                  (m) => m.id === (activeThread?.topic_mode ?? topicMode)
                )?.shortLabel ?? "General"}
              </Badge>
            </div>
          </CardHeader>

          <CardContent className="flex-1 flex flex-col justify-between gap-5 pt-5">
            {/* Message Stream or Empty Starter Frameworks */}
            {!activeThread || activeThread.messages.length === 0 ? (
              <div className="space-y-5 my-auto">
                <div className="text-center space-y-2 max-w-lg mx-auto">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-navy-900 text-electric-400">
                    <GraduationCap className="h-6 w-6" />
                  </div>
                  <h2 className="text-lg font-bold text-navy-900">
                    Decision Frameworks &amp; Engineering Guidance
                  </h2>
                  <p className="text-xs leading-relaxed text-slate-600">
                    Ask anything about semester electives, capstone ideas, offer
                    evaluations, GATE/MS vs placement, or switching tech stacks —
                    or launch with one of these templates:
                  </p>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  {DECISION_STARTERS.map((starter) => (
                    <button
                      key={starter.title}
                      type="button"
                      disabled={sending}
                      onClick={() => {
                        setTopicMode(starter.mode);
                        if (user.isAuthenticated && geminiConfigured) {
                          void sendQuestion(starter.prompt, starter.mode);
                        } else {
                          setDraftMessage(starter.prompt);
                        }
                      }}
                      className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-left transition-all hover:border-blue-300 hover:bg-electric-50/50 cursor-pointer"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-navy-900">
                          {starter.title}
                        </span>
                        <ArrowRight className="h-3.5 w-3.5 text-electric-500 shrink-0" />
                      </div>
                      <p className="mt-1.5 text-[11px] leading-relaxed text-slate-600">
                        {starter.prompt}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="space-y-4 max-h-[560px] overflow-y-auto pr-1">
                {activeThread.messages.map((msg) => {
                  const isUser = msg.role === "user";
                  const takeaway = msg.keyTakeaway;
                  const isPinned = Boolean(
                    takeaway && activeThread.pinned_takeaways.includes(takeaway)
                  );

                  return (
                    <div
                      key={msg.id}
                      className={cn(
                        "flex flex-col gap-2",
                        isUser ? "items-end" : "items-start"
                      )}
                    >
                      <div
                        className={cn(
                          "max-w-[92%] rounded-2xl px-4 py-3 text-sm leading-relaxed",
                          isUser
                            ? "bg-navy-900 text-white"
                            : "border border-slate-200 bg-slate-50/80 text-navy-900 space-y-3"
                        )}
                      >
                        <div className="space-y-2">
                          {formatMentorLines(msg.content).map((line, idx) => {
                            const isBullet =
                              line.startsWith("- ") || line.startsWith("• ");
                            return (
                              <p
                                key={`${msg.id}-l-${idx}`}
                                className={cn(
                                  "text-xs sm:text-sm leading-relaxed",
                                  isBullet && "pl-3 border-l-2 border-electric-500/60"
                                )}
                              >
                                {isBullet ? line.slice(2) : line}
                              </p>
                            );
                          })}
                        </div>

                        {/* Optional Decision Comparison Matrix */}
                        {!isUser &&
                          msg.decisionMatrix &&
                          msg.decisionMatrix.length > 0 && (
                            <div className="grid gap-2.5 sm:grid-cols-2 pt-2">
                              {msg.decisionMatrix.map((opt, idx) => (
                                <div
                                  key={`${msg.id}-opt-${idx}`}
                                  className="rounded-xl border border-slate-200 bg-white p-3 space-y-2 text-xs"
                                >
                                  <p className="font-bold text-navy-900">
                                    {opt.option}
                                  </p>
                                  <div>
                                    <span className="font-semibold text-emerald-700">
                                      Pros:
                                    </span>{" "}
                                    <span className="text-slate-600">
                                      {opt.pros.join(" • ")}
                                    </span>
                                  </div>
                                  <div>
                                    <span className="font-semibold text-amber-700">
                                      Tradeoffs:
                                    </span>{" "}
                                    <span className="text-slate-600">
                                      {opt.cons.join(" • ")}
                                    </span>
                                  </div>
                                  <p className="rounded-lg bg-electric-50 px-2.5 py-1.5 text-[11px] font-medium text-blue-800">
                                    Best when: {opt.bestWhen}
                                  </p>
                                </div>
                              ))}
                            </div>
                          )}

                        {/* Pin Takeaway + Recommended Module Actions */}
                        {!isUser && (
                          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200/80">
                            <div className="flex flex-wrap gap-1.5">
                              {(msg.actionLinks ?? []).map((lnk) => (
                                <Link
                                  key={`${msg.id}-${lnk.href}`}
                                  href={lnk.href}
                                  className="inline-flex items-center gap-1 rounded-full border border-blue-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-electric-500 hover:bg-electric-50"
                                >
                                  {lnk.href.includes("resume") ? (
                                    <FileText className="h-3 w-3" />
                                  ) : lnk.href.includes("roadmap") ? (
                                    <MapIcon className="h-3 w-3" />
                                  ) : lnk.href.includes("placement") ? (
                                    <Briefcase className="h-3 w-3" />
                                  ) : (
                                    <Layers className="h-3 w-3" />
                                  )}
                                  {lnk.label}
                                </Link>
                              ))}
                            </div>

                            {takeaway && (
                              <button
                                type="button"
                                disabled={pinningText === takeaway}
                                onClick={() =>
                                  void handlePinToggle(takeaway, isPinned)
                                }
                                className={cn(
                                  "inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer",
                                  isPinned
                                    ? "border-emerald-300 bg-emerald-50 text-emerald-700"
                                    : "border-slate-200 bg-white text-slate-600 hover:text-navy-900"
                                )}
                              >
                                {isPinned ? (
                                  <>
                                    <BookmarkCheck className="h-3 w-3" />
                                    Pinned Decision
                                  </>
                                ) : (
                                  <>
                                    <Bookmark className="h-3 w-3" />
                                    Pin Takeaway
                                  </>
                                )}
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Follow-up Chips + Composer */}
            <div className="space-y-3 border-t border-slate-100 pt-4">
              {latestMentorTurn?.suggestedFollowUps &&
                latestMentorTurn.suggestedFollowUps.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {latestMentorTurn.suggestedFollowUps.map((fq) => (
                      <button
                        key={fq}
                        type="button"
                        disabled={sending}
                        onClick={() => void sendQuestion(fq)}
                        className="rounded-full border border-blue-200 bg-electric-50/70 px-3 py-1 text-[11px] font-medium text-blue-700 hover:bg-electric-500 hover:text-white transition-colors cursor-pointer"
                      >
                        + {fq}
                      </button>
                    ))}
                  </div>
                )}

              {errorMessage && (
                <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-medium text-red-700">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{errorMessage}</span>
                </div>
              )}

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void sendQuestion(draftMessage);
                }}
                className="flex flex-col sm:flex-row gap-2"
              >
                <textarea
                  rows={2}
                  maxLength={3000}
                  value={draftMessage}
                  onChange={(e) => setDraftMessage(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      void sendQuestion(draftMessage);
                    }
                  }}
                  placeholder="Ask your AI Career Mentor about electives, capstone ideas, internship vs FTE offers, GATE/MS, or career pivots..."
                  className="flex-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-navy-900 placeholder:text-slate-400 focus:border-electric-500 focus:outline-none focus:ring-2 focus:ring-electric-500/20"
                />
                <Button
                  type="submit"
                  variant="electric"
                  disabled={
                    sending ||
                    !user.isAuthenticated ||
                    !geminiConfigured ||
                    draftMessage.trim().length < 4
                  }
                  className="sm:self-end h-11 px-5"
                >
                  {sending ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Thinking...
                    </>
                  ) : (
                    <>
                      <Send className="h-4 w-4" />
                      Ask Mentor
                    </>
                  )}
                </Button>
              </form>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
