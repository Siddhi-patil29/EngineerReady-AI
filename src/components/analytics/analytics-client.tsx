"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Activity,
  AlertCircle,
  ArrowRight,
  Award,
  BarChart3,
  Briefcase,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FileText,
  Info,
  Loader2,
  Mic,
  RefreshCw,
  Sparkles,
  Target,
  Trash2,
  TrendingUp,
  Video,
} from "lucide-react";
import type { DashboardUserSummary } from "@/components/dashboard/topbar";
import { BranchSelect } from "@/components/shared/branch-select";
import {
  CompetencyRadarChart,
  ReadinessGauge,
  TrajectoryChart,
} from "@/components/analytics/analytics-charts";
import type { AnalyticsTelemetry } from "@/lib/analytics/compute";
import type { AnalyticsSnapshotRecord } from "@/lib/analytics/fetch-telemetry";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

interface AnalyticsClientProps {
  user: DashboardUserSummary;
  geminiConfigured: boolean;
  initialTelemetry: AnalyticsTelemetry;
  initialSnapshots: AnalyticsSnapshotRecord[];
}

function tierBadgeVariant(tier: string) {
  if (tier === "Placement Ready") return "success" as const;
  if (tier === "Competitive") return "electric" as const;
  if (tier === "Developing") return "warning" as const;
  return "secondary" as const;
}

function mapModuleHref(moduleName: string): string {
  const lower = moduleName.toLowerCase();
  if (lower.includes("communication")) return "/dashboard/communication-coach";
  if (lower.includes("interview")) return "/dashboard/mock-interview";
  if (lower.includes("resume") || lower.includes("cv")) return "/dashboard/resume-builder";
  if (lower.includes("test") || lower.includes("aptitude")) return "/dashboard/mock-tests";
  if (lower.includes("roadmap")) return "/dashboard/career-roadmap";
  if (lower.includes("placement") || lower.includes("drive")) return "/dashboard/placement-prep";
  return "/dashboard";
}

export function AnalyticsClient({
  user,
  geminiConfigured,
  initialTelemetry,
  initialSnapshots,
}: AnalyticsClientProps) {
  const [telemetry, setTelemetry] =
    useState<AnalyticsTelemetry>(initialTelemetry);
  const [snapshots, setSnapshots] =
    useState<AnalyticsSnapshotRecord[]>(initialSnapshots);
  const [selectedSnapshotId, setSelectedSnapshotId] = useState<string | null>(
    initialSnapshots[0]?.id ?? null
  );
  const [activeTab, setActiveTab] = useState<string>("pillars");

  const [branchId, setBranchId] = useState<string>(initialTelemetry.branchId);
  const [targetRole, setTargetRole] = useState<string>(
    initialTelemetry.targetRole
  );
  const [refreshing, setRefreshing] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const selectedSnapshot =
    snapshots.find((s) => s.id === selectedSnapshotId) ?? snapshots[0] ?? null;

  async function refreshTelemetry(nextBranchId: string, nextRole: string) {
    if (!user.isAuthenticated) return;
    setRefreshing(true);
    setErrorMessage(null);
    try {
      const params = new URLSearchParams({
        branchId: nextBranchId,
        targetRole: nextRole.trim(),
      });
      const res = await fetch(`/api/analytics?${params.toString()}`);
      const data = (await res.json()) as {
        telemetry?: AnalyticsTelemetry;
        snapshots?: AnalyticsSnapshotRecord[];
        error?: string;
      };
      if (!res.ok) {
        setErrorMessage(data.error || "Unable to refresh analytics.");
        return;
      }
      if (data.telemetry) setTelemetry(data.telemetry);
      if (Array.isArray(data.snapshots)) setSnapshots(data.snapshots);
    } catch {
      setErrorMessage("Network error while refreshing analytics.");
    } finally {
      setRefreshing(false);
    }
  }

  async function handleGenerateDiagnostic() {
    if (!user.isAuthenticated) {
      setErrorMessage("Please sign in to generate and save AI Diagnostic Briefs.");
      return;
    }
    setGenerating(true);
    setErrorMessage(null);
    try {
      const res = await fetch("/api/analytics", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          branchId,
          targetRole: targetRole.trim() || telemetry.targetRole,
        }),
      });
      const data = (await res.json()) as {
        telemetry?: AnalyticsTelemetry;
        snapshot?: AnalyticsSnapshotRecord;
        error?: string;
      };
      if (!res.ok || !data.snapshot) {
        setErrorMessage(
          data.error || "Failed to generate Readiness Diagnostic Snapshot."
        );
        return;
      }
      if (data.telemetry) setTelemetry(data.telemetry);
      setSnapshots((prev) => [data.snapshot!, ...prev]);
      setSelectedSnapshotId(data.snapshot.id);
      setActiveTab("diagnostics");
    } catch {
      setErrorMessage("Network error while generating AI Diagnostic Brief.");
    } finally {
      setGenerating(false);
    }
  }

  async function handleDeleteSnapshot(id: string) {
    setDeletingId(id);
    setErrorMessage(null);
    try {
      const res = await fetch(`/api/analytics?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        setErrorMessage(data.error || "Failed to delete snapshot.");
        return;
      }
      const next = snapshots.filter((s) => s.id !== id);
      setSnapshots(next);
      if (selectedSnapshotId === id) {
        setSelectedSnapshotId(next[0]?.id ?? null);
      }
    } catch {
      setErrorMessage("Network error while deleting snapshot.");
    } finally {
      setDeletingId(null);
    }
  }

  const sortedPillarsByGap = [...telemetry.pillars].sort(
    (a, b) => a.benchmarkTarget - a.score - (b.benchmarkTarget - b.score)
  );
  const topFocusPillar = sortedPillarsByGap[sortedPillarsByGap.length - 1];
  const strongestPillar = [...telemetry.pillars].sort(
    (a, b) => b.score - a.score
  )[0];

  const totalFunnel = telemetry.counts.applicationsTotal;
  const interviewingOrOffer = telemetry.funnel
    .filter((f) => f.stage === "interviewing" || f.stage === "offer")
    .reduce((acc, f) => acc + f.count, 0);
  const funnelMax = Math.max(
    1,
    ...telemetry.funnel.map((f) => f.count)
  );

  return (
    <div className="space-y-6">
      {/* Guest Notice */}
      {!user.isAuthenticated && (
        <div className="flex flex-col gap-3 rounded-xl border border-blue-200 bg-electric-50/80 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <Info className="h-5 w-5 text-electric-500 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-navy-900">
                Sign in to unlock your live cross-module Performance Analytics
              </p>
              <p className="mt-0.5 text-xs text-slate-600">
                Once signed in, all scores from Communication Coach, Mock
                Interviews, Resume Builder, Mock Tests, Career Roadmap, and
                Placement Prep stream here automatically.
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

      {/* Header & Controls */}
      <Card>
        <CardContent className="p-6">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
            <div className="space-y-2 max-w-2xl">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="electric" className="font-mono">
                  Module 07 • Performance Analytics
                </Badge>
                <Badge variant="success" className="font-mono">
                  Phase 8 • Live
                </Badge>
                <Badge variant="outline" className="font-mono">
                  {telemetry.branchCode}
                </Badge>
              </div>
              <h1 className="text-2xl font-bold tracking-tight text-navy-900">
                Performance Analytics &amp; Readiness Index
              </h1>
              <p className="text-sm text-slate-600">
                Unified telemetry across Communication Drills, AI Mock
                Interviews, Resume ATS Checks, Mock Tests, Roadmaps, and Drive
                Pipelines calibrated for{" "}
                <strong className="text-navy-900">{telemetry.branchName}</strong>
                .
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:w-[460px]">
              <div className="space-y-1">
                <label
                  htmlFor="analytics-branch"
                  className="text-[11px] font-semibold uppercase tracking-wider text-slate-500"
                >
                  Calibration Branch
                </label>
                <BranchSelect
                  id="analytics-branch"
                  value={branchId}
                  onValueChange={(next) => {
                    setBranchId(next);
                    void refreshTelemetry(next, targetRole);
                  }}
                />
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="analytics-target-role"
                  className="text-[11px] font-semibold uppercase tracking-wider text-slate-500"
                >
                  Target Role Benchmark
                </label>
                <div className="flex gap-1.5">
                  <Input
                    id="analytics-target-role"
                    value={targetRole}
                    onChange={(e) => setTargetRole(e.target.value)}
                    placeholder="e.g. Software Development Engineer"
                    className="h-10 text-xs"
                  />
                  {user.isAuthenticated && (
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      onClick={() => void refreshTelemetry(branchId, targetRole)}
                      disabled={refreshing}
                      title="Refresh telemetry"
                      aria-label="Refresh telemetry"
                    >
                      <RefreshCw
                        className={cn("h-4 w-4", refreshing && "animate-spin")}
                      />
                    </Button>
                  )}
                </div>
              </div>

              <div className="sm:col-span-2 flex flex-wrap items-center gap-2 pt-1">
                <Button
                  type="button"
                  variant="electric"
                  onClick={handleGenerateDiagnostic}
                  disabled={generating || !geminiConfigured || !user.isAuthenticated}
                  className="w-full sm:w-auto"
                >
                  {generating ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Analyzing Cross-Module Data...
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4" />
                      Generate AI Diagnostic Snapshot
                    </>
                  )}
                </Button>
                {!geminiConfigured && (
                  <span className="text-xs text-amber-700">
                    Server GEMINI_API_KEY required for AI synthesis
                  </span>
                )}
              </div>
            </div>
          </div>

          {errorMessage && (
            <div className="mt-4 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Hero Readiness Index + 4 KPI Cards */}
      <div className="grid gap-4 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <CardContent className="flex flex-col sm:flex-row items-center gap-5 p-6">
            <ReadinessGauge
              score={telemetry.readinessIndex}
              tier={telemetry.readinessTier}
            />
            <div className="space-y-2 text-center sm:text-left">
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Readiness Tier
                </span>
                <Badge variant={tierBadgeVariant(telemetry.readinessTier)}>
                  {telemetry.readinessTier}
                </Badge>
              </div>
              <h2 className="text-lg font-bold text-navy-900">
                Composite Engineering Index
              </h2>
              <p className="text-xs leading-relaxed text-slate-600">
                Weighted score combining technical interviews &amp; core tests
                (30%), communication (20%), ATS resume quality (20%), mock-test
                aptitude (15%), and execution consistency (15%).
              </p>
              <p className="font-mono text-[11px] text-slate-500">
                Benchmark: {telemetry.targetRole}
              </p>
            </div>
          </CardContent>
        </Card>

        <div className="grid gap-4 sm:grid-cols-2 lg:col-span-7">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardDescription className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Recorded Evidence
              </CardDescription>
              <Activity className="h-4 w-4 text-electric-500" />
            </CardHeader>
            <CardContent>
              <div className="font-mono text-2xl font-bold text-navy-900">
                {telemetry.totalEvidenceCount}
              </div>
              <p className="mt-1 text-xs text-slate-500">
                {telemetry.sessionsLast30Days} logged in last 30 days • Avg{" "}
                {telemetry.evaluatedAverage !== null
                  ? `${telemetry.evaluatedAverage}/100`
                  : "--/100"}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardDescription className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Priority Bottleneck
              </CardDescription>
              <Target className="h-4 w-4 text-electric-500" />
            </CardHeader>
            <CardContent>
              <div className="text-lg font-bold text-navy-900 truncate">
                {topFocusPillar ? topFocusPillar.shortLabel : "Technical"}
              </div>
              <p className="mt-1 text-xs text-slate-500">
                {topFocusPillar
                  ? `${topFocusPillar.score}% vs ${topFocusPillar.benchmarkTarget}% benchmark`
                  : "Calibrating"}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardDescription className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Strongest Pillar
              </CardDescription>
              <Award className="h-4 w-4 text-electric-500" />
            </CardHeader>
            <CardContent>
              <div className="text-lg font-bold text-navy-900 truncate">
                {strongestPillar && strongestPillar.score > 0
                  ? `${strongestPillar.shortLabel} (${strongestPillar.score}%)`
                  : "Not yet scored"}
              </div>
              <p className="mt-1 text-xs text-slate-500">
                {strongestPillar && strongestPillar.score > 0
                  ? strongestPillar.detail
                  : "Complete any scored module to establish a peak pillar"}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardDescription className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Placement Funnel
              </CardDescription>
              <Briefcase className="h-4 w-4 text-electric-500" />
            </CardHeader>
            <CardContent>
              <div className="font-mono text-2xl font-bold text-navy-900">
                {totalFunnel} Drives
              </div>
              <p className="mt-1 text-xs text-slate-500">
                {interviewingOrOffer} interviewing/offer •{" "}
                {telemetry.counts.offersCount} offer(s)
              </p>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Interactive SVG Charts Grid */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <div>
                <CardTitle className="text-lg">
                  5-Pillar Readiness Radar
                </CardTitle>
                <CardDescription>
                  Your readiness shape against {telemetry.branchCode} hiring
                  benchmarks
                </CardDescription>
              </div>
              <BarChart3 className="h-4 w-4 text-electric-500 shrink-0" />
            </div>
          </CardHeader>
          <CardContent>
            <CompetencyRadarChart pillars={telemetry.pillars} />
          </CardContent>
        </Card>

        <Card className="lg:col-span-7">
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <div>
                <CardTitle className="text-lg">
                  Cross-Module Score Trajectory
                </CardTitle>
                <CardDescription>
                  Chronological progress across Communication, Mock Interviews,
                  Mock Tests, ATS CV, and Roadmaps
                </CardDescription>
              </div>
              <TrendingUp className="h-4 w-4 text-electric-500 shrink-0" />
            </div>
          </CardHeader>
          <CardContent>
            <TrajectoryChart trajectory={telemetry.trajectory} />
          </CardContent>
        </Card>
      </div>

      {/* Granular Analytics Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="flex flex-wrap h-auto gap-1 w-full sm:w-fit">
          <TabsTrigger value="pillars">Pillar Breakdown</TabsTrigger>
          <TabsTrigger value="topics">Topic Mastery &amp; Speech</TabsTrigger>
          <TabsTrigger value="funnel">Drive Funnel</TabsTrigger>
          <TabsTrigger value="diagnostics">
            AI Diagnostics ({snapshots.length})
          </TabsTrigger>
        </TabsList>

        {/* Tab 1: Pillar Breakdown & Role Benchmarks */}
        <TabsContent value="pillars" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {telemetry.pillars.map((pillar) => {
              const gap = pillar.benchmarkTarget - pillar.score;
              const meetsTarget = gap <= 0;
              return (
                <Card key={pillar.key} className="flex flex-col justify-between">
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant="outline" className="font-mono text-[11px]">
                        Weight {pillar.weightPercent}%
                      </Badge>
                      <Badge
                        variant={
                          meetsTarget
                            ? "success"
                            : pillar.score > 0
                              ? "electric"
                              : "secondary"
                        }
                        className="font-mono text-[11px]"
                      >
                        {meetsTarget
                          ? "On Target"
                          : `Gap ${gap}%`}
                      </Badge>
                    </div>
                    <CardTitle className="mt-2 text-base">
                      {pillar.label}
                    </CardTitle>
                    <CardDescription className="text-xs">
                      {pillar.detail}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="flex items-end justify-between text-xs">
                      <span className="font-mono text-2xl font-bold text-navy-900">
                        {pillar.score}%
                      </span>
                      <span className="font-mono text-slate-500">
                        Target {pillar.benchmarkTarget}%
                      </span>
                    </div>
                    <div className="relative h-2.5 w-full overflow-hidden rounded-full bg-slate-200/80">
                      <div
                        className="absolute inset-y-0 left-0 rounded-full bg-electric-500/25 border-r-2 border-electric-500"
                        style={{ width: `${pillar.benchmarkTarget}%` }}
                      />
                      <div
                        className="absolute inset-y-0 left-0 rounded-full bg-navy-900"
                        style={{ width: `${pillar.score}%` }}
                      />
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      className="w-full justify-between"
                      asChild
                    >
                      <Link href={pillar.href}>
                        <span>Practice in {pillar.moduleLabel}</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </Button>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </TabsContent>

        {/* Tab 2: Topic Mastery, Mock Tests, Communication & Interview Metrics */}
        <TabsContent value="topics" className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-12">
            {/* Topic Mastery Heatmap / Accuracy Table */}
            <Card className="lg:col-span-7">
              <CardHeader>
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <CardTitle className="text-lg">
                      Topic-Level Mastery (Mock Tests)
                    </CardTitle>
                    <CardDescription>
                      Aggregated accuracy per topic across{" "}
                      {telemetry.counts.testsCompleted} completed assessment(s)
                    </CardDescription>
                  </div>
                  <ClipboardCheck className="h-4 w-4 text-electric-500" />
                </div>
              </CardHeader>
              <CardContent>
                {telemetry.testDiagnostics.allTopics.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-6 text-center space-y-3">
                    <p className="text-sm font-semibold text-navy-900">
                      No Mock Test topic data yet
                    </p>
                    <p className="text-xs text-slate-600 max-w-md mx-auto">
                      Complete any Core Branch or Quantitative Mock Test to map
                      strong topics vs. weak topics automatically.
                    </p>
                    <Button variant="electric" size="sm" asChild>
                      <Link href="/dashboard/mock-tests">
                        Take a Mock Test
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {telemetry.testDiagnostics.allTopics.map((topic) => (
                      <div
                        key={topic.topic}
                        className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-3.5 space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-semibold text-navy-900">
                            {topic.topic}
                          </span>
                          <span className="font-mono text-slate-600">
                            {topic.correct}/{topic.total} correct •{" "}
                            <strong
                              className={
                                topic.accuracy >= 75
                                  ? "text-emerald-700"
                                  : topic.accuracy >= 50
                                    ? "text-amber-700"
                                    : "text-red-700"
                              }
                            >
                              {topic.accuracy}%
                            </strong>
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
                          <div
                            className={cn(
                              "h-full rounded-full transition-all",
                              topic.accuracy >= 75
                                ? "bg-emerald-500"
                                : topic.accuracy >= 50
                                  ? "bg-amber-500"
                                  : "bg-red-500"
                            )}
                            style={{ width: `${topic.accuracy}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Communication & Interview Sub-Metrics */}
            <div className="lg:col-span-5 space-y-6">
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-base">
                      Communication &amp; Delivery Stats
                    </CardTitle>
                    <Mic className="h-4 w-4 text-electric-500" />
                  </div>
                  <CardDescription>
                    Averages across {telemetry.counts.communication} speech
                    drill(s)
                  </CardDescription>
                </CardHeader>
                <CardContent className="grid grid-cols-2 gap-3 text-xs">
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                    <p className="text-slate-500">Clarity Avg</p>
                    <p className="mt-1 font-mono text-lg font-bold text-navy-900">
                      {telemetry.communicationDiagnostics.avgClarity}%
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                    <p className="text-slate-500">Structure Avg</p>
                    <p className="mt-1 font-mono text-lg font-bold text-navy-900">
                      {telemetry.communicationDiagnostics.avgStructure}%
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                    <p className="text-slate-500">Tech Precision</p>
                    <p className="mt-1 font-mono text-lg font-bold text-navy-900">
                      {telemetry.communicationDiagnostics.avgTechnicalPrecision}%
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                    <p className="text-slate-500">Fillers / Drill</p>
                    <p className="mt-1 font-mono text-lg font-bold text-navy-900">
                      {telemetry.communicationDiagnostics.avgFillersPerResponse}
                    </p>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-base">
                      Interview &amp; Resume Telemetry
                    </CardTitle>
                    <Video className="h-4 w-4 text-electric-500" />
                  </div>
                  <CardDescription>
                    Mock Interview dimensions and CV ATS posture
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3 text-xs">
                  <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5">
                    <span className="text-slate-600">
                      Interview Technical / Problem Solving
                    </span>
                    <span className="font-mono font-bold text-navy-900">
                      {telemetry.interviewDiagnostics.avgTechnical}% /{" "}
                      {telemetry.interviewDiagnostics.avgProblemSolving}%
                    </span>
                  </div>
                  <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5">
                    <span className="text-slate-600">
                      Latest Interview Verdict
                    </span>
                    <Badge variant="electric">
                      {telemetry.interviewDiagnostics.latestHireReadiness ??
                        "Pending"}
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5">
                    <span className="flex items-center gap-1.5 text-slate-600">
                      <FileText className="h-3.5 w-3.5 text-electric-500" />
                      Best Resume ATS Score
                    </span>
                    <span className="font-mono font-bold text-navy-900">
                      {telemetry.resumeDiagnostics.bestAtsScore !== null
                        ? `${telemetry.resumeDiagnostics.bestAtsScore} / 100`
                        : "Unscored"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5">
                    <span className="flex items-center gap-1.5 text-slate-600">
                      <Clock className="h-3.5 w-3.5 text-electric-500" />
                      Mock Test Speed Pace
                    </span>
                    <span className="font-mono font-bold text-navy-900">
                      {telemetry.testDiagnostics.avgSecondsPerQuestion !== null
                        ? `${telemetry.testDiagnostics.avgSecondsPerQuestion}s / Q`
                        : "--"}
                    </span>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </TabsContent>

        {/* Tab 3: Placement Funnel */}
        <TabsContent value="funnel" className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <CardTitle className="text-lg">
                    Application Pipeline &amp; Conversion Funnel
                  </CardTitle>
                  <CardDescription>
                    Live breakdown across {telemetry.counts.applicationsTotal}{" "}
                    tracked job/internship applications and{" "}
                    {telemetry.counts.playbooksTotal} company playbooks
                  </CardDescription>
                </div>
                <Button variant="outline" size="sm" asChild>
                  <Link href="/dashboard/placement-prep">
                    Open Placement Tracker
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {telemetry.funnel.map((stage) => {
                const widthPct = Math.round((stage.count / funnelMax) * 100);
                return (
                  <div key={stage.stage} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-navy-900">
                        {stage.label}
                      </span>
                      <span className="font-mono text-slate-600">
                        {stage.count}
                      </span>
                    </div>
                    <div className="h-3 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={cn(
                          "h-full rounded-full transition-all",
                          stage.stage === "offer"
                            ? "bg-emerald-500"
                            : stage.stage === "rejected"
                              ? "bg-slate-400"
                              : "bg-electric-500"
                        )}
                        style={{ width: `${stage.count > 0 ? Math.max(8, widthPct) : 0}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 4: AI Diagnostic Briefs & 7-Day Sprint Plan */}
        <TabsContent value="diagnostics" className="space-y-6">
          {snapshots.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center p-10 text-center space-y-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-electric-50 text-electric-500">
                  <Sparkles className="h-6 w-6" />
                </div>
                <h3 className="text-base font-bold text-navy-900">
                  No Saved AI Diagnostic Snapshots Yet
                </h3>
                <p className="max-w-md text-xs leading-relaxed text-slate-600">
                  Generate your first AI Diagnostic Snapshot above to synthesize
                  your cross-module metrics into prioritized bottlenecks and a
                  7-day improvement sprint.
                </p>
                <Button
                  variant="electric"
                  onClick={handleGenerateDiagnostic}
                  disabled={
                    generating || !geminiConfigured || !user.isAuthenticated
                  }
                >
                  <Sparkles className="h-4 w-4" />
                  Generate First Diagnostic Snapshot
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-6 lg:grid-cols-12">
              {/* Snapshot History Sidebar */}
              <Card className="lg:col-span-4 h-fit">
                <CardHeader>
                  <CardTitle className="text-base">
                    Saved Readiness Snapshots
                  </CardTitle>
                  <CardDescription>
                    Track your Composite Readiness Index over time
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-2.5">
                  {snapshots.map((snap) => {
                    const isSelected = selectedSnapshot?.id === snap.id;
                    return (
                      <div
                        key={snap.id}
                        className={cn(
                          "flex items-center justify-between gap-2 rounded-xl border p-3 transition-colors",
                          isSelected
                            ? "border-electric-500 bg-electric-50/60"
                            : "border-slate-200 bg-slate-50/60 hover:bg-slate-50"
                        )}
                      >
                        <button
                          type="button"
                          onClick={() => setSelectedSnapshotId(snap.id)}
                          className="flex-1 text-left cursor-pointer min-w-0"
                        >
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-sm font-bold text-navy-900">
                              {snap.readiness_index}/100
                            </span>
                            <Badge variant={tierBadgeVariant(snap.readiness_tier)}>
                              {snap.readiness_tier}
                            </Badge>
                          </div>
                          <p className="mt-1 text-xs font-medium text-slate-700 truncate">
                            {snap.target_role}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {new Date(snap.created_at).toLocaleDateString()} •{" "}
                            {snap.total_evidence_count} evidence items
                          </p>
                        </button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => void handleDeleteSnapshot(snap.id)}
                          disabled={deletingId === snap.id}
                          aria-label="Delete snapshot"
                          className="text-slate-400 hover:text-red-600 shrink-0"
                        >
                          {deletingId === snap.id ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Trash2 className="h-4 w-4" />
                          )}
                        </Button>
                      </div>
                    );
                  })}
                </CardContent>
              </Card>

              {/* Selected Snapshot Details */}
              {selectedSnapshot && (
                <div className="lg:col-span-8 space-y-6">
                  <Card>
                    <CardHeader>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <CardTitle className="text-lg">
                            AI Executive Readiness Synthesis
                          </CardTitle>
                          <CardDescription>
                            Generated{" "}
                            {new Date(
                              selectedSnapshot.created_at
                            ).toLocaleString()}{" "}
                            • {selectedSnapshot.target_role}
                          </CardDescription>
                        </div>
                        <Badge
                          variant={tierBadgeVariant(
                            selectedSnapshot.readiness_tier
                          )}
                          className="font-mono"
                        >
                          Index {selectedSnapshot.readiness_index}/100 •{" "}
                          {selectedSnapshot.readiness_tier}
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <p className="rounded-xl border border-blue-100 bg-electric-50/50 p-4 text-sm leading-relaxed text-navy-900">
                        {selectedSnapshot.executive_summary}
                      </p>

                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                          Verified Strengths
                        </p>
                        <ul className="space-y-2">
                          {(selectedSnapshot.strengths ?? []).map((item) => (
                            <li
                              key={item}
                              className="flex items-start gap-2.5 text-xs text-slate-700"
                            >
                              <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Prioritized Bottlenecks */}
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-base">
                        Prioritized Bottleneck Interventions
                      </CardTitle>
                      <CardDescription>
                        Highest-leverage score gaps ranked by impact on target
                        role shortlisting
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      {(selectedSnapshot.priority_gaps ?? []).map((gap, idx) => (
                        <div
                          key={`${gap.area}-${idx}`}
                          className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-2"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-sm font-bold text-navy-900">
                              {gap.area}
                            </span>
                            <Badge variant="warning" className="font-mono">
                              {gap.currentScore}% → Target {gap.targetScore}%
                            </Badge>
                          </div>
                          <p className="text-xs text-slate-600">{gap.impact}</p>
                          <p className="text-xs font-medium text-navy-900">
                            Action: {gap.action}
                          </p>
                        </div>
                      ))}
                    </CardContent>
                  </Card>

                  {/* 7-Day Sprint Plan */}
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-base">
                        7-Day Readiness Calibration Sprint
                      </CardTitle>
                      <CardDescription>
                        Targeted daily modules and measurable milestones
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      {(selectedSnapshot.weekly_action_plan ?? []).map(
                        (step, idx) => (
                          <div
                            key={`${step.dayRange}-${idx}`}
                            className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4"
                          >
                            <div className="space-y-1">
                              <div className="flex items-center gap-2">
                                <Badge variant="electric" className="font-mono">
                                  {step.dayRange}
                                </Badge>
                                <span className="text-xs font-semibold text-navy-900">
                                  {step.focusModule}
                                </span>
                              </div>
                              <p className="text-xs text-slate-700">
                                {step.task}
                              </p>
                              <p className="font-mono text-[11px] text-emerald-700">
                                Goal: {step.metricGoal}
                              </p>
                            </div>
                            <Button
                              variant="outline"
                              size="sm"
                              className="shrink-0"
                              asChild
                            >
                              <Link href={mapModuleHref(step.focusModule)}>
                                Open Module
                                <ArrowRight className="h-3.5 w-3.5" />
                              </Link>
                            </Button>
                          </div>
                        )
                      )}
                    </CardContent>
                  </Card>
                </div>
              )}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
