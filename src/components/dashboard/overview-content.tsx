"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  Award,
  BarChart3,
  BookOpen,
  Briefcase,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Compass,
  FileText,
  Info,
  Map as MapIcon,
  Mic,
  Target,
  Video,
} from "lucide-react";
import { resolveBranch } from "@/data/branches";
import { MODULE_STATUS_LABELS, PLATFORM_MODULES } from "@/data/modules";
import { BranchSelect } from "@/components/shared/branch-select";
import { ModuleIcon } from "@/components/shared/module-icon";
import {
  ReadinessChart,
  type CompetencyDimension,
} from "@/components/dashboard/readiness-chart";
import type { DashboardUserSummary } from "@/components/dashboard/topbar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export interface DashboardActivityItem {
  id: string;
  kind:
    | "communication"
    | "interview"
    | "resume"
    | "test"
    | "roadmap"
    | "placement"
    | "analytics"
    | "mentor";
  title: string;
  score: number | null;
  status: "completed" | "in_progress";
  created_at: string;
}

interface OverviewContentProps {
  user: DashboardUserSummary;
  recentSessions?: DashboardActivityItem[];
}

function combineMetric(a: number, b: number): number {
  if (a > 0 && b > 0) return Math.round((a + b) / 2);
  return a || b;
}

function buildDimensions(
  branchId: string,
  communicationAvg: number,
  interviewAvg: number,
  resumeAvg: number,
  testAvg: number,
  roadmapAvg: number
): CompetencyDimension[] {
  const combinedTechnical = combineMetric(interviewAvg, testAvg);

  if (
    branchId === "cse" ||
    branchId === "it" ||
    branchId === "cse-it"
  ) {
    return [
      {
        label: "Data Structures, Algorithms & Coding",
        targetWeight: 90,
        currentBaseline: combinedTechnical,
        description: "Problem-solving speed, edge cases, and complexity analysis.",
      },
      {
        label: "CS Fundamentals & System Design",
        targetWeight: 82,
        currentBaseline: combinedTechnical,
        description: "OS, DBMS, Networks, and clean service architecture.",
      },
      {
        label: "Technical Communication & STAR",
        targetWeight: 78,
        currentBaseline: communicationAvg,
        description: "Explaining tradeoffs and project ownership clearly.",
      },
      {
        label: "ATS Resume & Project Impact",
        targetWeight: 85,
        currentBaseline: combineMetric(resumeAvg, roadmapAvg),
        description: "Quantified outcomes, roadmap progress, and keyword match.",
      },
    ];
  }

  return [
    {
      label: "Core Engineering Fundamentals",
      targetWeight: 88,
      currentBaseline: combinedTechnical,
      description: "Branch domain theory, standards, and practical problem solving.",
    },
    {
      label: "Applied Tools & Lab / Project Depth",
      targetWeight: 82,
      currentBaseline: roadmapAvg,
      description: "CAD/CAE, simulation, firmware, or roadmap milestones.",
    },
    {
      label: "Technical Communication & Interview Clarity",
      targetWeight: 76,
      currentBaseline: communicationAvg,
      description: "Structured defense of design choices and behavioral responses.",
    },
    {
      label: "Aptitude & Placement Readiness",
      targetWeight: 80,
      currentBaseline: combineMetric(resumeAvg, testAvg),
      description: "Quantitative reasoning, ATS resume quality, and role alignment.",
    },
  ];
}

export function OverviewContent({
  user,
  recentSessions = [],
}: OverviewContentProps) {
  const [selectedBranchId, setSelectedBranchId] = useState(
    resolveBranch(user.branchId).id
  );

  const activeBranch = resolveBranch(selectedBranchId);

  const completedComm = recentSessions.filter(
    (s) => s.kind === "communication" && typeof s.score === "number"
  );
  const completedInterviews = recentSessions.filter(
    (s) => s.kind === "interview" && s.status === "completed" && typeof s.score === "number"
  );
  const scoredResumes = recentSessions.filter(
    (s) => s.kind === "resume" && typeof s.score === "number"
  );
  const completedTests = recentSessions.filter(
    (s) => s.kind === "test" && s.status === "completed" && typeof s.score === "number"
  );
  const roadmaps = recentSessions.filter(
    (s) => s.kind === "roadmap" && typeof s.score === "number"
  );

  const communicationAvg =
    completedComm.length > 0
      ? Math.round(
          completedComm.reduce((sum, s) => sum + (s.score ?? 0), 0) /
            completedComm.length
        )
      : 0;

  const interviewAvg =
    completedInterviews.length > 0
      ? Math.round(
          completedInterviews.reduce((sum, s) => sum + (s.score ?? 0), 0) /
            completedInterviews.length
        )
      : 0;

  const resumeAvg =
    scoredResumes.length > 0
      ? Math.round(
          scoredResumes.reduce((sum, s) => sum + (s.score ?? 0), 0) /
            scoredResumes.length
        )
      : 0;

  const testAvg =
    completedTests.length > 0
      ? Math.round(
          completedTests.reduce((sum, s) => sum + (s.score ?? 0), 0) /
            completedTests.length
        )
      : 0;

  const roadmapAvg =
    roadmaps.length > 0
      ? Math.round(
          roadmaps.reduce((sum, s) => sum + (s.score ?? 0), 0) /
            roadmaps.length
        )
      : 0;

  const scoredAll = [
    ...completedComm,
    ...completedInterviews,
    ...scoredResumes,
    ...completedTests,
  ];
  const overallAvg =
    scoredAll.length > 0
      ? Math.round(
          scoredAll.reduce((sum, s) => sum + (s.score ?? 0), 0) /
            scoredAll.length
        )
      : null;

  const completedTotal =
    completedComm.length +
    completedInterviews.length +
    scoredResumes.length +
    completedTests.length;
  const dimensions = buildDimensions(
    activeBranch.id,
    communicationAvg,
    interviewAvg,
    resumeAvg,
    testAvg,
    roadmapAvg
  );

  const todayIsoDate = new Date().toISOString().slice(0, 10);
  const todaySessions = recentSessions.filter(
    (s) => s.created_at.slice(0, 10) === todayIsoDate
  );
  const dailyGoalMinutes = user.dailyGoalMinutes ?? 30;
  const estimatedMinutesToday = todaySessions.length * 15;
  const dailyGoalProgress = Math.min(
    100,
    Math.round((estimatedMinutesToday / dailyGoalMinutes) * 100)
  );
  const doneCommOrIntToday = todaySessions.some(
    (s) => s.kind === "communication" || s.kind === "interview"
  );
  const doneTestOrRoadmapToday = todaySessions.some(
    (s) => s.kind === "test" || s.kind === "roadmap"
  );
  const doneResumeOrPlacementToday = todaySessions.some(
    (s) => s.kind === "resume" || s.kind === "placement"
  );

  const scoredHistory = recentSessions
    .filter((s) => typeof s.score === "number")
    .slice(0, 6)
    .reverse();

  return (
    <div className="space-y-6">
      {/* Guest Preview Notice */}
      {!user.isAuthenticated && (
        <div className="flex flex-col gap-3 rounded-xl border border-blue-200 bg-electric-50/80 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <Info className="h-5 w-5 text-electric-500 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-navy-900">
                You are viewing the Student Dashboard UI in Preview Mode
              </p>
              <p className="mt-0.5 text-xs text-slate-600">
                Sign in or create an account to save your engineering branch
                profile and run AI Communication Coach &amp; Mock Interviews.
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

      {/* Welcome Header & Branch Context Switcher */}
      <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs lg:flex-row lg:items-center lg:justify-between animate-fade-up">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="electric" className="font-mono">
              {activeBranch.code}
            </Badge>
            {user.academicYear && user.currentSemester ? (
              <Badge variant="secondary" className="font-mono text-[11px]">
                Year {user.academicYear} • Sem {user.currentSemester}
              </Badge>
            ) : (
              <Link
                href="/dashboard/settings"
                className="text-xs font-medium text-electric-500 hover:underline"
              >
                + Set Academic Year &amp; Semester
              </Link>
            )}
            {user.graduationYear ? (
              <span className="text-xs font-medium text-slate-500">
                Class of {user.graduationYear}
              </span>
            ) : (
              <Link
                href="/dashboard/settings"
                className="text-xs font-medium text-slate-500 hover:text-electric-500"
              >
                • Graduation Year unset
              </Link>
            )}
            {user.targetRole ? (
              <Badge variant="outline" className="text-[11px]">
                Career Goal: {user.targetRole}
              </Badge>
            ) : user.isAuthenticated ? (
              <Link
                href="/dashboard/settings"
                className="text-xs font-medium text-electric-500 hover:underline"
              >
                + Set Career Goal
              </Link>
            ) : null}
          </div>
          <h2 className="text-2xl font-bold tracking-tight text-navy-900">
            {user.isAuthenticated
              ? `Welcome back, ${user.fullName}`
              : "Engineering Career Workspace"}
          </h2>
          <p className="text-sm text-slate-600 max-w-2xl">
            {user.hasConfiguredProfile
              ? `${activeBranch.name} — ${activeBranch.tagline}`
              : `Currently previewing ${activeBranch.name}. Switch tracks anytime or save your branch & semester in Profile Settings.`}
          </p>
        </div>

        <div className="w-full lg:w-72 space-y-1.5">
          <label
            htmlFor="dashboard-branch-select"
            className="text-xs font-semibold uppercase tracking-wider text-slate-500"
          >
            Active Engineering Branch
          </label>
          <BranchSelect
            id="dashboard-branch-select"
            value={selectedBranchId}
            onValueChange={setSelectedBranchId}
          />
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardDescription className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Overall Progress
            </CardDescription>
            <Target className="h-4 w-4 text-electric-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-navy-900 font-mono">
              {overallAvg !== null ? `${overallAvg} / 100` : "-- / 100"}
            </div>
            <p className="mt-1 text-xs text-slate-500">
              {overallAvg !== null
                ? `Across ${completedTotal} evaluated session${
                    completedTotal === 1 ? "" : "s"
                  }`
                : "Complete a Coach, Interview, Resume, or Test to score"}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardDescription className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Daily Practice Goal
            </CardDescription>
            <Clock className="h-4 w-4 text-electric-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-navy-900 font-mono">
              {estimatedMinutesToday} / {dailyGoalMinutes} min
            </div>
            <p className="mt-1 text-xs text-slate-500">
              {todaySessions.length} session
              {todaySessions.length === 1 ? "" : "s"} logged today (
              {dailyGoalProgress}%)
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardDescription className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Completed Sessions
            </CardDescription>
            <Activity className="h-4 w-4 text-electric-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-navy-900 font-mono">
              {completedTotal}
            </div>
            <p className="mt-1 text-xs text-slate-500">
              {completedTotal > 0
                ? `${completedComm.length} coach • ${completedInterviews.length} int • ${scoredResumes.length} CV • ${completedTests.length} test`
                : "Record drills, tests, or CV checks to build telemetry"}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardDescription className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Target Roles Mapped
            </CardDescription>
            <Award className="h-4 w-4 text-electric-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-navy-900 font-mono">
              {activeBranch.targetRoles.length}
            </div>
            <p className="mt-1 text-xs text-slate-500 truncate">
              {user.targetRole || `${activeBranch.targetRoles[0]} & more`}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Main Two-Column Section: Competency & Skill Charts + Daily Goals + Branch Focus */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7 space-y-6">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <div>
                  <CardTitle className="text-lg">
                    Skill Improvement &amp; Readiness Blueprint
                  </CardTitle>
                  <CardDescription>
                    Role benchmarks for {activeBranch.shortName} alongside your
                    recorded assessment scores.
                  </CardDescription>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="font-mono text-[11px]">
                    {overallAvg !== null ? `${overallAvg}% Avg` : "0% Recorded"}
                  </Badge>
                  <Link
                    href="/dashboard/analytics"
                    className="text-xs font-semibold text-electric-500 hover:underline whitespace-nowrap"
                  >
                    Deep Analytics →
                  </Link>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-5">
              <ReadinessChart
                dimensions={dimensions}
                branchCode={activeBranch.code}
              />

              {scoredHistory.length > 0 && (
                <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-navy-900">
                      Recent Score Trend ({scoredHistory.length} checkpoints)
                    </span>
                    <span className="font-mono text-slate-500">Latest right →</span>
                  </div>
                  <div className="grid grid-cols-6 gap-2 items-end h-20 pt-2">
                    {scoredHistory.map((item) => {
                      const val = Math.max(8, Math.min(100, item.score ?? 0));
                      return (
                        <div
                          key={`trend-${item.kind}-${item.id}`}
                          className="flex flex-col items-center gap-1 h-full justify-end"
                          title={`${item.title}: ${item.score}/100`}
                        >
                          <span className="font-mono text-[10px] font-semibold text-navy-900">
                            {item.score}%
                          </span>
                          <div className="w-full rounded-t-md bg-slate-200/70 h-12 flex items-end overflow-hidden">
                            <div
                              className="w-full rounded-t-md bg-electric-500 transition-all duration-300"
                              style={{ height: `${val}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Daily Practice Goals Widget */}
          <Card>
            <CardHeader className="pb-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle className="text-base">
                    Daily Practice Goals ({dailyGoalMinutes} min target)
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Build placement momentum with short daily engineering sprints
                  </CardDescription>
                </div>
                <Link
                  href="/dashboard/settings"
                  className="text-xs font-semibold text-electric-500 hover:underline"
                >
                  Adjust Goal
                </Link>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
                <div
                  className="h-full rounded-full bg-electric-500 transition-all duration-500"
                  style={{ width: `${dailyGoalProgress}%` }}
                />
              </div>

              <div className="grid gap-2.5 sm:grid-cols-3 pt-1">
                <Link
                  href="/dashboard/communication-coach"
                  className="flex items-start gap-2 rounded-xl border border-slate-200 bg-slate-50/60 p-3 hover:border-blue-300 transition-colors"
                >
                  <CheckCircle2
                    className={`h-4 w-4 shrink-0 mt-0.5 ${
                      doneCommOrIntToday ? "text-emerald-600" : "text-slate-400"
                    }`}
                  />
                  <div>
                    <p className="text-xs font-semibold text-navy-900">
                      1 Speaking / Interview Drill
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {doneCommOrIntToday ? "Done today" : "10–15 min"}
                    </p>
                  </div>
                </Link>

                <Link
                  href="/dashboard/mock-tests"
                  className="flex items-start gap-2 rounded-xl border border-slate-200 bg-slate-50/60 p-3 hover:border-blue-300 transition-colors"
                >
                  <CheckCircle2
                    className={`h-4 w-4 shrink-0 mt-0.5 ${
                      doneTestOrRoadmapToday
                        ? "text-emerald-600"
                        : "text-slate-400"
                    }`}
                  />
                  <div>
                    <p className="text-xs font-semibold text-navy-900">
                      1 Mock Test / Roadmap Step
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {doneTestOrRoadmapToday ? "Done today" : "10–15 min"}
                    </p>
                  </div>
                </Link>

                <Link
                  href="/dashboard/placement-prep"
                  className="flex items-start gap-2 rounded-xl border border-slate-200 bg-slate-50/60 p-3 hover:border-blue-300 transition-colors"
                >
                  <CheckCircle2
                    className={`h-4 w-4 shrink-0 mt-0.5 ${
                      doneResumeOrPlacementToday
                        ? "text-emerald-600"
                        : "text-slate-400"
                    }`}
                  />
                  <div>
                    <p className="text-xs font-semibold text-navy-900">
                      1 Resume / Drive Review
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {doneResumeOrPlacementToday ? "Done today" : "5–10 min"}
                    </p>
                  </div>
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-5 space-y-6">
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-electric-500" />
                <CardTitle className="text-lg">
                  {activeBranch.code} Core Focus Areas
                </CardTitle>
              </div>
              <CardDescription>
                Key technical subjects and standards prioritized for your track.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                  Core Subjects
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {activeBranch.coreSubjects.map((subject) => (
                    <Badge key={subject} variant="secondary">
                      {subject}
                    </Badge>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                  Tools &amp; Standards
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {activeBranch.toolsAndStandards.map((tool) => (
                    <span
                      key={tool}
                      className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 font-mono text-xs text-slate-700"
                    >
                      {tool}
                    </span>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                <p className="text-xs font-semibold text-navy-900">
                  Interview Focus
                </p>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  {activeBranch.interviewFocus}
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Recent Activity */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-electric-500" />
                  <CardTitle className="text-lg">Recent Activity</CardTitle>
                </div>
                <Link
                  href="/dashboard/mock-interview"
                  className="text-xs font-semibold text-electric-500 hover:underline"
                >
                  Start Interview
                </Link>
              </div>
            </CardHeader>
            <CardContent>
              {recentSessions.length > 0 ? (
                <div className="space-y-2.5">
                  {recentSessions.slice(0, 4).map((session) => (
                    <Link
                      key={`${session.kind}-${session.id}`}
                      href={
                        session.kind === "interview"
                          ? "/dashboard/mock-interview"
                          : session.kind === "resume"
                            ? "/dashboard/resume-builder"
                            : session.kind === "test"
                              ? "/dashboard/mock-tests"
                              : session.kind === "roadmap"
                                ? "/dashboard/career-roadmap"
                                : session.kind === "placement"
                                  ? "/dashboard/placement-prep"
                                  : session.kind === "analytics"
                                    ? "/dashboard/analytics"
                                    : session.kind === "mentor"
                                      ? "/dashboard/career-mentor"
                                      : "/dashboard/communication-coach"
                      }
                      className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/60 p-3 transition-colors hover:border-blue-200 hover:bg-electric-50/40"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        {session.kind === "interview" ? (
                          <Video className="h-4 w-4 text-electric-500 shrink-0" />
                        ) : session.kind === "resume" ? (
                          <FileText className="h-4 w-4 text-electric-500 shrink-0" />
                        ) : session.kind === "test" ? (
                          <ClipboardCheck className="h-4 w-4 text-electric-500 shrink-0" />
                        ) : session.kind === "roadmap" ? (
                          <MapIcon className="h-4 w-4 text-electric-500 shrink-0" />
                        ) : session.kind === "placement" ? (
                          <Briefcase className="h-4 w-4 text-electric-500 shrink-0" />
                        ) : session.kind === "analytics" ? (
                          <BarChart3 className="h-4 w-4 text-electric-500 shrink-0" />
                        ) : session.kind === "mentor" ? (
                          <Compass className="h-4 w-4 text-electric-500 shrink-0" />
                        ) : (
                          <Mic className="h-4 w-4 text-electric-500 shrink-0" />
                        )}
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-navy-900 truncate">
                            {session.title}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {new Date(session.created_at).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                      <Badge
                        variant={
                          session.status === "completed" ? "electric" : "secondary"
                        }
                        className="font-mono shrink-0"
                      >
                        {session.score !== null
                          ? `${session.score}/100`
                          : "In Progress"}
                      </Badge>
                    </Link>
                  ))}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/60 px-4 py-7 text-center">
                  <Compass className="h-8 w-8 text-slate-400 mb-2.5" />
                  <p className="text-sm font-semibold text-navy-900">
                    No practice sessions recorded yet
                  </p>
                  <p className="mt-1 max-w-xs text-xs text-slate-500 leading-relaxed">
                    Launch an AI Communication Coach drill or Mock Interview to
                    record your first readiness scores.
                  </p>
                  <div className="mt-4 flex flex-wrap justify-center gap-2">
                    <Button variant="electric" size="sm" asChild>
                      <Link href="/dashboard/communication-coach">
                        Communication Coach
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </Button>
                    <Button variant="outline" size="sm" asChild>
                      <Link href="/dashboard/mock-interview">Mock Interview</Link>
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* All 8 Career Modules Grid */}
      <div className="space-y-4">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-lg font-bold text-navy-900">
              Platform Modules
            </h3>
            <p className="text-sm text-slate-600">
              Launch any of the 8 live AI readiness, analytics, and career
              mentorship modules.
            </p>
          </div>
          <Button variant="outline" size="sm" asChild>
            <Link href="/dashboard/settings">Profile &amp; Environment Status</Link>
          </Button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {PLATFORM_MODULES.map((mod) => (
            <Link
              key={mod.slug}
              href={`/dashboard/${mod.slug}`}
              className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-2xs transition-all hover:border-blue-300 hover:shadow-sm"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-4">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-electric-50 text-electric-500 border border-blue-100 group-hover:bg-electric-500 group-hover:text-white transition-colors">
                    <ModuleIcon name={mod.iconName} className="h-5 w-5" />
                  </div>
                  <Badge
                    variant={
                      mod.status === "available"
                        ? "success"
                        : mod.status === "beta"
                          ? "electric"
                          : "secondary"
                    }
                    className="font-mono text-[11px]"
                  >
                    {MODULE_STATUS_LABELS[mod.status]}
                  </Badge>
                </div>
                <h4 className="text-sm font-bold text-navy-900 group-hover:text-electric-500 transition-colors">
                  {mod.title}
                </h4>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                  {mod.description}
                </p>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-semibold text-navy-900 group-hover:text-electric-500">
                <span>
                  {mod.status === "coming_soon"
                    ? "View roadmap"
                    : mod.status === "beta"
                      ? "Open beta module"
                      : "Launch module"}
                </span>
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
