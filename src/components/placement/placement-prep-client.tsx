"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowUpRight,
  Award,
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  Circle,
  ClipboardCheck,
  ExternalLink,
  FileText,
  Globe,
  Info,
  Layers,
  Loader2,
  MapPin,
  Mic,
  Plus,
  Search,
  Sparkles,
  Target,
  Trash2,
  Video,
} from "lucide-react";
import { resolveBranch } from "@/data/branches";
import { BranchSelect } from "@/components/shared/branch-select";
import type { DashboardUserSummary } from "@/components/dashboard/topbar";
import type {
  ApplicationChecklistItem,
  ApplicationDriveType,
  ApplicationStage,
  LikelyQuestionItem,
  PlacementHiringTier,
  PlaybookChecklistItem,
  SelectionRoundItem,
} from "@/lib/gemini/placement";
import {
  buildPortalLinks,
  getBranchTargetCompanies,
  type OpportunitySearchResult,
  type OpportunityTypeFilter,
} from "@/lib/placement/catalog";
import type { SavedResumeSummary } from "@/lib/resume/format-context";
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
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export interface PlacementApplicationRecord {
  id: string;
  company_name: string;
  role_title: string;
  drive_type: ApplicationDriveType;
  engineering_branch: string;
  stage: ApplicationStage;
  package_ctc: string;
  application_url: string;
  deadline_date: string | null;
  notes: string;
  readiness_checklist: ApplicationChecklistItem[];
  created_at: string;
  updated_at: string;
}

export interface PlacementPlaybookRecord {
  id: string;
  company_or_track: string;
  target_role: string;
  engineering_branch: string;
  hiring_tier: PlacementHiringTier;
  overview: string;
  selection_rounds: SelectionRoundItem[];
  must_prepare_topics: string[];
  likely_questions: LikelyQuestionItem[];
  prep_checklist: PlaybookChecklistItem[];
  completion_percentage: number;
  model_used: string;
  created_at: string;
  updated_at: string;
}

interface PlacementPrepClientProps {
  user: DashboardUserSummary;
  geminiConfigured: boolean;
  initialApplications: PlacementApplicationRecord[];
  initialPlaybooks: PlacementPlaybookRecord[];
  savedResumes: SavedResumeSummary[];
}

const HIRING_TIERS: {
  id: PlacementHiringTier;
  label: string;
  description: string;
}[] = [
  {
    id: "product_tech",
    label: "Product & Tech Engineering",
    description: "DSA/Coding, System Design & technical project deep dives.",
  },
  {
    id: "core_psu",
    label: "Core Branch & Industrial / PSU",
    description: "Domain fundamentals, CAD/PLC/VLSI/Simulation & plant codes.",
  },
  {
    id: "service_it",
    label: "Campus Digital / IT Services",
    description: "Aptitude, SQL/OOP coding basics & STAR HR rounds.",
  },
  {
    id: "startup_intern",
    label: "Startup / Internship Fast-Track",
    description: "Live hands-on building, repo walkthroughs & shipping speed.",
  },
];

const QUICK_COMPANY_PATTERNS = [
  "TCS Digital / Prime Campus Drive",
  "Amazon / Product SDE Intern",
  "L&T / Tata Projects Core GET",
  "Siemens / Bosch Automation & Controls",
  "Accenture / Cognizant GenC Next",
  "Qualcomm / Texas Instruments ECE/VLSI",
];

const STAGE_META: Record<
  ApplicationStage,
  { label: string; badgeVariant: "secondary" | "electric" | "warning" | "success" }
> = {
  saved: { label: "Shortlisted", badgeVariant: "secondary" },
  applied: { label: "Applied", badgeVariant: "electric" },
  oa_test: { label: "OA / Test Stage", badgeVariant: "warning" },
  interviewing: { label: "Interviewing", badgeVariant: "electric" },
  offer: { label: "Offer Received", badgeVariant: "success" },
  rejected: { label: "Closed / Rejected", badgeVariant: "secondary" },
};

const DRIVE_LABELS: Record<ApplicationDriveType, string> = {
  campus_drive: "Campus Drive",
  off_campus: "Off-Campus",
  internship: "Internship",
  referral: "Referral",
};

export function PlacementPrepClient({
  user,
  geminiConfigured,
  initialApplications,
  initialPlaybooks,
  savedResumes,
}: PlacementPrepClientProps) {
  const initialBranchObj = resolveBranch(user.branchId);
  const [branchId, setBranchId] = useState(initialBranchObj.id);

  const [applications, setApplications] =
    useState<PlacementApplicationRecord[]>(initialApplications);
  const [playbooks, setPlaybooks] =
    useState<PlacementPlaybookRecord[]>(initialPlaybooks);
  const [activePlaybook, setActivePlaybook] =
    useState<PlacementPlaybookRecord | null>(initialPlaybooks[0] ?? null);
  const [showPlaybookForm, setShowPlaybookForm] = useState(
    initialPlaybooks.length === 0
  );

  // Playbook builder state
  const [companyOrTrack, setCompanyOrTrack] = useState("");
  const [playbookRole, setPlaybookRole] = useState(
    user.targetRole || initialBranchObj.targetRoles[0] || "Graduate Engineer"
  );
  const [hiringTier, setHiringTier] =
    useState<PlacementHiringTier>("product_tech");
  const [selectedResumeId, setSelectedResumeId] = useState<string>(
    savedResumes[0]?.id ?? "none"
  );
  const [jobDescription, setJobDescription] = useState("");

  // Application pipeline tracker state
  const [stageFilter, setStageFilter] = useState<"all" | ApplicationStage>("all");
  const [showAddApp, setShowAddApp] = useState(false);
  const [appCompany, setAppCompany] = useState("");
  const [appRole, setAppRole] = useState("");
  const [appDriveType, setAppDriveType] =
    useState<ApplicationDriveType>("campus_drive");
  const [appStage, setAppStage] = useState<ApplicationStage>("applied");
  const [appCtc, setAppCtc] = useState("");
  const [appDeadline, setAppDeadline] = useState("");
  const [appUrl, setAppUrl] = useState("");
  const [appNotes, setAppNotes] = useState("");

  const [activeTab, setActiveTab] = useState<
    "discover" | "playbooks" | "pipeline"
  >("discover");

  // Internship & job openings search state
  const [searchQuery, setSearchQuery] = useState(
    user.targetRole || initialBranchObj.targetRoles[0] || "Software Engineer"
  );
  const [searchType, setSearchType] =
    useState<OpportunityTypeFilter>("internship");
  const [searchLocation, setSearchLocation] = useState("India / Remote");
  const [isSearching, setIsSearching] = useState(false);
  const [searchResult, setSearchResult] =
    useState<OpportunitySearchResult | null>(null);

  const [isGenerating, setIsGenerating] = useState(false);
  const [isSavingApp, setIsSavingApp] = useState(false);
  const [isMutating, setIsMutating] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const activeBranch = resolveBranch(branchId);

  function handleBranchChange(nextId: string) {
    setBranchId(nextId);
    const resolved = resolveBranch(nextId);
    if (!user.targetRole) {
      setPlaybookRole(resolved.targetRoles[0] ?? "Graduate Engineer");
      setSearchQuery(resolved.targetRoles[0] ?? "Engineering Intern");
    }
  }

  async function handleSearchOpenings(
    overrideQuery?: string,
    overrideType?: OpportunityTypeFilter
  ) {
    if (!user.isAuthenticated) {
      setErrorMessage(
        "Please sign in to search live internships and company openings."
      );
      return;
    }

    const q = (overrideQuery ?? searchQuery).trim();
    const oppType = overrideType ?? searchType;
    if (overrideQuery) setSearchQuery(overrideQuery);
    if (overrideType) setSearchType(overrideType);

    setErrorMessage(null);
    setStatusMessage(null);
    setIsSearching(true);
    try {
      const params = new URLSearchParams({
        query: q,
        branchId,
        opportunityType: oppType,
        location: searchLocation.trim(),
      });
      const res = await fetch(`/api/placement-prep/search?${params.toString()}`);
      const data = (await res.json()) as OpportunitySearchResult & {
        error?: string;
      };
      if (!res.ok) {
        setErrorMessage(
          data.error || "Unable to search internships and openings right now."
        );
        return;
      }
      setSearchResult(data);
    } catch {
      setErrorMessage("Network error while searching job openings.");
    } finally {
      setIsSearching(false);
    }
  }

  async function handleTrackDiscoveredOpportunity(item: {
    companyName: string;
    roleTitle: string;
    driveType: ApplicationDriveType;
    applicationUrl?: string;
    packageCtc?: string;
    notes?: string;
  }) {
    if (!user.isAuthenticated) {
      setErrorMessage("Please sign in to save companies to your tracker.");
      return;
    }
    setErrorMessage(null);
    setStatusMessage(null);
    setIsSavingApp(true);
    try {
      const res = await fetch("/api/placement-prep", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "create_application",
          companyName: item.companyName,
          roleTitle: item.roleTitle,
          driveType: item.driveType,
          engineeringBranch: branchId,
          stage: "saved",
          packageCtc: item.packageCtc ?? "",
          applicationUrl: item.applicationUrl ?? "",
          notes: item.notes ?? "",
        }),
      });
      const data = (await res.json()) as {
        application?: PlacementApplicationRecord;
        error?: string;
      };
      if (res.ok && data.application) {
        setApplications((prev) => [data.application!, ...prev]);
        setStatusMessage(
          `Saved "${item.companyName} — ${item.roleTitle}" to your Application Tracker.`
        );
      } else {
        setErrorMessage(data.error || "Failed to save to Application Tracker.");
      }
    } finally {
      setIsSavingApp(false);
    }
  }

  function handlePrefillPlaybookFromDiscovery(
    companyName: string,
    roleTitle: string,
    tier: PlacementHiringTier
  ) {
    setCompanyOrTrack(companyName);
    setPlaybookRole(roleTitle);
    setHiringTier(tier);
    setShowPlaybookForm(true);
    setActiveTab("playbooks");
  }

  async function handleGeneratePlaybook(e: React.FormEvent) {
    e.preventDefault();
    setErrorMessage(null);
    setStatusMessage(null);

    if (!companyOrTrack.trim()) {
      setErrorMessage("Enter a company name or hiring track first.");
      return;
    }

    setIsGenerating(true);
    try {
      const res = await fetch("/api/placement-prep", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "generate_playbook",
          engineeringBranch: branchId,
          companyOrTrack: companyOrTrack.trim(),
          targetRole: playbookRole.trim() || activeBranch.targetRoles[0],
          hiringTier,
          jobDescription: jobDescription.trim() || undefined,
          resumeId: selectedResumeId !== "none" ? selectedResumeId : undefined,
        }),
      });
      const data = (await res.json()) as {
        playbook?: PlacementPlaybookRecord;
        error?: string;
      };
      if (!res.ok || !data.playbook) {
        setErrorMessage(data.error || "Could not generate placement playbook.");
        return;
      }

      setPlaybooks((prev) => [data.playbook!, ...prev]);
      setActivePlaybook(data.playbook);
      setShowPlaybookForm(false);
      setStatusMessage(`Created prep playbook for ${data.playbook.company_or_track}.`);
    } catch {
      setErrorMessage("Network error while generating placement playbook.");
    } finally {
      setIsGenerating(false);
    }
  }

  async function handleTogglePlaybookItem(playbookId: string, itemId: string) {
    if (isMutating) return;
    setIsMutating(true);
    try {
      const res = await fetch("/api/placement-prep", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "toggle_playbook_item",
          playbookId,
          itemId,
        }),
      });
      const data = (await res.json()) as { playbook?: PlacementPlaybookRecord };
      if (res.ok && data.playbook) {
        setActivePlaybook(data.playbook);
        setPlaybooks((prev) =>
          prev.map((p) => (p.id === data.playbook!.id ? data.playbook! : p))
        );
      }
    } finally {
      setIsMutating(false);
    }
  }

  async function handleAddApplicationFromPlaybook(pb: PlacementPlaybookRecord) {
    setErrorMessage(null);
    setStatusMessage(null);
    setIsSavingApp(true);
    try {
      const res = await fetch("/api/placement-prep", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "create_application",
          companyName: pb.company_or_track,
          roleTitle: pb.target_role,
          driveType:
            pb.hiring_tier === "startup_intern" ? "internship" : "campus_drive",
          engineeringBranch: pb.engineering_branch,
          stage: "saved",
          notes: `Playbook topics: ${pb.must_prepare_topics.slice(0, 4).join(", ")}`,
        }),
      });
      const data = (await res.json()) as {
        application?: PlacementApplicationRecord;
        error?: string;
      };
      if (res.ok && data.application) {
        setApplications((prev) => [data.application!, ...prev]);
        setStatusMessage(
          `Added "${pb.company_or_track}" to your Application Pipeline Tracker.`
        );
        setActiveTab("pipeline");
      } else {
        setErrorMessage(data.error || "Could not add to application tracker.");
      }
    } finally {
      setIsSavingApp(false);
    }
  }

  async function handleCreateApplication(e: React.FormEvent) {
    e.preventDefault();
    setErrorMessage(null);
    setStatusMessage(null);

    if (!appCompany.trim() || !appRole.trim()) {
      setErrorMessage("Company name and role title are required.");
      return;
    }

    setIsSavingApp(true);
    try {
      const res = await fetch("/api/placement-prep", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "create_application",
          companyName: appCompany.trim(),
          roleTitle: appRole.trim(),
          driveType: appDriveType,
          engineeringBranch: branchId,
          stage: appStage,
          packageCtc: appCtc.trim(),
          deadlineDate: appDeadline || undefined,
          applicationUrl: appUrl.trim(),
          notes: appNotes.trim(),
        }),
      });
      const data = (await res.json()) as {
        application?: PlacementApplicationRecord;
        error?: string;
      };

      if (!res.ok || !data.application) {
        setErrorMessage(data.error || "Failed to add job application.");
        return;
      }

      setApplications((prev) => [data.application!, ...prev]);
      setAppCompany("");
      setAppRole("");
      setAppCtc("");
      setAppDeadline("");
      setAppUrl("");
      setAppNotes("");
      setShowAddApp(false);
      setStatusMessage(`Tracked application: ${data.application.company_name}.`);
    } catch {
      setErrorMessage("Network error while saving application.");
    } finally {
      setIsSavingApp(false);
    }
  }

  async function handleUpdateApplication(
    applicationId: string,
    patch: { stage?: ApplicationStage; toggleChecklistId?: string }
  ) {
    if (isMutating) return;
    setIsMutating(true);
    try {
      const res = await fetch("/api/placement-prep", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update_application",
          applicationId,
          ...patch,
        }),
      });
      const data = (await res.json()) as {
        application?: PlacementApplicationRecord;
      };
      if (res.ok && data.application) {
        setApplications((prev) =>
          prev.map((a) => (a.id === data.application!.id ? data.application! : a))
        );
      }
    } finally {
      setIsMutating(false);
    }
  }

  async function handleDeleteRecord(type: "application" | "playbook", id: string) {
    const res = await fetch(
      `/api/placement-prep?type=${type}&id=${encodeURIComponent(id)}`,
      { method: "DELETE" }
    );
    if (!res.ok) return;
    if (type === "application") {
      setApplications((prev) => prev.filter((a) => a.id !== id));
    } else {
      const remaining = playbooks.filter((p) => p.id !== id);
      setPlaybooks(remaining);
      if (activePlaybook?.id === id) {
        setActivePlaybook(remaining[0] ?? null);
        if (remaining.length === 0) setShowPlaybookForm(true);
      }
    }
  }

  const pipelineStats = useMemo(() => {
    const applied = applications.filter((a) => a.stage === "applied").length;
    const activeInterview = applications.filter(
      (a) => a.stage === "oa_test" || a.stage === "interviewing"
    ).length;
    const offers = applications.filter((a) => a.stage === "offer").length;
    return {
      total: applications.length,
      applied,
      activeInterview,
      offers,
    };
  }, [applications]);

  const filteredApplications = useMemo(() => {
    if (stageFilter === "all") return applications;
    return applications.filter((a) => a.stage === stageFilter);
  }, [applications, stageFilter]);

  return (
    <div className="space-y-6">
      {!user.isAuthenticated && (
        <div className="flex flex-col gap-3 rounded-xl border border-blue-200 bg-electric-50/80 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <Info className="h-5 w-5 text-electric-500 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-navy-900">
                Sign in to save Company Playbooks &amp; Track Placement Drives
              </p>
              <p className="mt-0.5 text-xs text-slate-600">
                Keep your company hiring rounds, drive readiness checklists, and
                application pipeline persisted in Supabase.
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
              Add a valid Gemini API key to generate AI company playbooks. You can
              still track applications and readiness checklists below.
            </p>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <Badge variant="success" className="font-mono">
              Phase 7 • Live
            </Badge>
            <span className="text-xs font-medium text-slate-500">
              Module 06 • Campus &amp; Off-Campus Placement Engine
            </span>
          </div>
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-navy-900">
            Job and Placement Preparation
          </h2>
          <p className="mt-1 text-sm text-slate-600 max-w-2xl">
            Search live internships &amp; job openings, build company-specific
            hiring playbooks, and track every campus &amp; off-campus pipeline.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-right">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Tracked Drives
            </p>
            <p className="text-base font-bold font-mono text-navy-900">
              {pipelineStats.total}
            </p>
          </div>
        </div>
      </div>

      {errorMessage && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800">
          {errorMessage}
        </div>
      )}

      {statusMessage && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800">
          {statusMessage}
        </div>
      )}

      <Tabs
        value={activeTab}
        onValueChange={(v) =>
          setActiveTab(v as "discover" | "playbooks" | "pipeline")
        }
      >
        <TabsList className="grid w-full max-w-2xl grid-cols-3 h-auto">
          <TabsTrigger value="discover" className="py-2 text-xs sm:text-sm">
            <Search className="h-3.5 w-3.5 mr-1.5" />
            Search Openings
          </TabsTrigger>
          <TabsTrigger value="playbooks" className="py-2 text-xs sm:text-sm">
            <Sparkles className="h-3.5 w-3.5 mr-1.5" />
            Playbooks ({playbooks.length})
          </TabsTrigger>
          <TabsTrigger value="pipeline" className="py-2 text-xs sm:text-sm">
            <Briefcase className="h-3.5 w-3.5 mr-1.5" />
            Tracker ({applications.length})
          </TabsTrigger>
        </TabsList>

        {/* TAB 0: Search Internships, Companies & Live Job Openings */}
        <TabsContent value="discover" className="space-y-6 pt-3">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Search className="h-5 w-5 text-electric-500" />
                Search Internships, Companies &amp; Job Openings
              </CardTitle>
              <CardDescription>
                Queries live public job feeds (Remotive &amp; Arbeitnow), Google
                Search grounding via Gemini, and direct career portals tailored
                for <strong className="text-navy-900">{activeBranch.code}</strong>.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void handleSearchOpenings();
                }}
                className="grid gap-3 md:grid-cols-12"
              >
                <div className="md:col-span-4 space-y-1">
                  <Label htmlFor="opp-query" className="text-xs">
                    Role, Skill or Company Keyword
                  </Label>
                  <Input
                    id="opp-query"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="e.g. Software Intern, Robotics, NVIDIA, VLSI..."
                  />
                </div>

                <div className="md:col-span-2 space-y-1">
                  <Label htmlFor="opp-type" className="text-xs">
                    Opening Type
                  </Label>
                  <Select
                    value={searchType}
                    onValueChange={(v) =>
                      setSearchType(v as OpportunityTypeFilter)
                    }
                  >
                    <SelectTrigger id="opp-type">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="internship">Internships</SelectItem>
                      <SelectItem value="full_time">Full-Time</SelectItem>
                      <SelectItem value="campus_get">Campus / GET</SelectItem>
                      <SelectItem value="all">All Types</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="md:col-span-3 space-y-1">
                  <Label htmlFor="opp-branch" className="text-xs">
                    Engineering Branch
                  </Label>
                  <BranchSelect
                    id="opp-branch"
                    value={branchId}
                    onValueChange={handleBranchChange}
                  />
                </div>

                <div className="md:col-span-3 space-y-1">
                  <Label htmlFor="opp-loc" className="text-xs">
                    Preferred Location
                  </Label>
                  <div className="flex gap-2">
                    <Input
                      id="opp-loc"
                      value={searchLocation}
                      onChange={(e) => setSearchLocation(e.target.value)}
                      placeholder="India / Remote"
                    />
                    <Button
                      type="submit"
                      variant="electric"
                      disabled={isSearching || !user.isAuthenticated}
                      className="shrink-0"
                    >
                      {isSearching ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Search className="h-4 w-4" />
                      )}
                      Search
                    </Button>
                  </div>
                </div>
              </form>

              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mr-1">
                  Quick Search:
                </span>
                {[
                  "Software Engineer Intern",
                  "AI / Machine Learning Intern",
                  "Embedded & VLSI Intern",
                  "Robotics / ROS2 Intern",
                  "Mechanical Design Engineer",
                  "Data Analyst Intern",
                ].map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    disabled={isSearching}
                    onClick={() => void handleSearchOpenings(chip, "internship")}
                    className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:border-electric-500 hover:text-navy-900 cursor-pointer"
                  >
                    {chip}
                  </button>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Live Search Results Section */}
          {searchResult && (
            <div className="space-y-6">
              {/* Google-Grounded Web Highlights */}
              {(searchResult.webInsightsSummary ||
                searchResult.groundedWebLinks.length > 0) && (
                <Card className="border-blue-200 bg-electric-50/40">
                  <CardHeader className="pb-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <CardTitle className="flex items-center gap-2 text-base">
                        <Globe className="h-4 w-4 text-electric-500" />
                        Live Web Hiring Discovery (Google Search Grounded)
                      </CardTitle>
                      <div className="flex flex-wrap gap-1.5">
                        {searchResult.sourcesChecked.map((src) => (
                          <Badge
                            key={src}
                            variant="outline"
                            className="bg-white font-mono text-[10px]"
                          >
                            {src}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {searchResult.webInsightsSummary && (
                      <div className="rounded-xl border border-blue-100 bg-white p-4 text-xs leading-relaxed text-navy-900 space-y-1.5">
                        {searchResult.webInsightsSummary
                          .split(/\n+/)
                          .map((line, idx) => (
                            <p key={idx}>{line}</p>
                          ))}
                      </div>
                    )}
                    {searchResult.groundedWebLinks.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {searchResult.groundedWebLinks.map((lnk) => (
                          <a
                            key={lnk.url}
                            href={lnk.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-white px-3 py-1.5 text-xs font-semibold text-electric-500 hover:bg-electric-50"
                          >
                            <ExternalLink className="h-3 w-3 shrink-0" />
                            <span className="max-w-[220px] truncate">
                              {lnk.title}
                            </span>
                          </a>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              )}

              {/* Live Public Board Listings */}
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <CardTitle className="text-base">
                        Live Public Job &amp; Internship Postings (
                        {searchResult.liveOpenings.length})
                      </CardTitle>
                      <CardDescription className="text-xs">
                        Real-time openings matching &ldquo;{searchResult.query}
                        &rdquo; from Remotive &amp; Arbeitnow feeds
                      </CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  {searchResult.liveOpenings.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-6 text-center text-xs text-slate-600">
                      No direct public feed matches returned for &ldquo;
                      {searchResult.query}&rdquo;. Try broader keywords or use
                      the verified portal search links and target companies below.
                    </div>
                  ) : (
                    <div className="grid gap-3 md:grid-cols-2">
                      {searchResult.liveOpenings.map((job) => (
                        <div
                          key={job.id}
                          className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 space-y-3"
                        >
                          <div className="space-y-1.5">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <Badge
                                variant={
                                  job.type === "Internship"
                                    ? "success"
                                    : "electric"
                                }
                                className="text-[11px]"
                              >
                                {job.type}
                              </Badge>
                              <span className="font-mono text-[10px] text-slate-400">
                                via {job.source}
                              </span>
                            </div>
                            <h4 className="text-sm font-bold text-navy-900">
                              {job.title}
                            </h4>
                            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
                              <span className="inline-flex items-center gap-1 font-semibold text-navy-900">
                                <Building2 className="h-3.5 w-3.5 text-electric-500" />
                                {job.company}
                              </span>
                              <span className="inline-flex items-center gap-1">
                                <MapPin className="h-3 w-3 text-slate-400" />
                                {job.location}
                              </span>
                            </div>
                            {job.compensation && (
                              <p className="font-mono text-[11px] font-semibold text-emerald-700">
                                {job.compensation}
                              </p>
                            )}
                            {job.tags.length > 0 && (
                              <div className="flex flex-wrap gap-1 pt-1">
                                {job.tags.map((tag) => (
                                  <span
                                    key={tag}
                                    className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] text-slate-600"
                                  >
                                    {tag}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-2.5">
                            <a
                              href={job.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-navy-900 hover:border-electric-500 hover:text-electric-500"
                            >
                              Apply Link
                              <ArrowUpRight className="h-3.5 w-3.5" />
                            </a>
                            <Button
                              type="button"
                              variant="electric"
                              size="sm"
                              disabled={isSavingApp}
                              onClick={() =>
                                void handleTrackDiscoveredOpportunity({
                                  companyName: job.company,
                                  roleTitle: job.title,
                                  driveType:
                                    job.type === "Internship"
                                      ? "internship"
                                      : "off_campus",
                                  applicationUrl: job.url,
                                  packageCtc: job.compensation,
                                  notes: `Location: ${job.location} | Source: ${job.source}`,
                                })
                              }
                            >
                              <Plus className="h-3.5 w-3.5" />
                              Track
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() =>
                                handlePrefillPlaybookFromDiscovery(
                                  job.company,
                                  job.title,
                                  job.type === "Internship"
                                    ? "startup_intern"
                                    : "product_tech"
                                )
                              }
                            >
                              Prep Playbook
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          )}

          {/* Verified Direct Portal Search Launchers + Branch Target Companies */}
          <div className="grid gap-6 lg:grid-cols-12">
            <Card className="lg:col-span-5">
              <CardHeader>
                <CardTitle className="text-base">
                  Direct Job &amp; Internship Portals
                </CardTitle>
                <CardDescription className="text-xs">
                  Pre-filtered live searches for &ldquo;{searchQuery}&rdquo; (
                  {searchLocation || "India"})
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-2.5">
                {(
                  searchResult?.portalLinks ??
                  buildPortalLinks(searchQuery, searchType, searchLocation)
                ).map((portal) => (
                  <a
                    key={portal.portal}
                    href={portal.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 transition-colors hover:border-blue-300 hover:bg-electric-50/50"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-navy-900">
                          {portal.portal}
                        </span>
                        <Badge variant="secondary" className="text-[10px]">
                          {portal.bestFor}
                        </Badge>
                      </div>
                      <p className="mt-0.5 text-[11px] text-slate-600 truncate">
                        {portal.subtitle}
                      </p>
                    </div>
                    <ArrowUpRight className="h-4 w-4 text-electric-500 shrink-0" />
                  </a>
                ))}
              </CardContent>
            </Card>

            <Card className="lg:col-span-7">
              <CardHeader>
                <CardTitle className="text-base">
                  Top Hiring Companies for {activeBranch.code}
                </CardTitle>
                <CardDescription className="text-xs">
                  Visit official careers portals, generate interview playbooks,
                  or track companies in 1 click
                </CardDescription>
              </CardHeader>
              <CardContent className="grid gap-3 sm:grid-cols-2">
                {(
                  searchResult?.targetCompanies ??
                  getBranchTargetCompanies(branchId)
                ).map((company) => (
                  <div
                    key={company.name}
                    className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-3.5 space-y-3"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <h4 className="text-sm font-bold text-navy-900">
                          {company.name}
                        </h4>
                        <a
                          href={company.careersUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-electric-500 hover:underline shrink-0"
                        >
                          Careers
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      </div>
                      <p className="text-[11px] text-slate-500">
                        {company.sector}
                      </p>
                      <div className="mt-2 flex flex-wrap gap-1">
                        {company.typicalRoles.map((r) => (
                          <Badge
                            key={r}
                            variant="outline"
                            className="text-[10px]"
                          >
                            {r}
                          </Badge>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="flex-1 text-xs"
                        onClick={() =>
                          handlePrefillPlaybookFromDiscovery(
                            company.name,
                            company.typicalRoles[0] ?? activeBranch.targetRoles[0],
                            company.hiringTier
                          )
                        }
                      >
                        <Sparkles className="h-3 w-3 text-electric-500" />
                        Playbook
                      </Button>
                      <Button
                        type="button"
                        variant="electric"
                        size="sm"
                        disabled={isSavingApp}
                        className="flex-1 text-xs"
                        onClick={() =>
                          void handleTrackDiscoveredOpportunity({
                            companyName: company.name,
                            roleTitle:
                              company.typicalRoles[0] ?? "Engineering Intern",
                            driveType:
                              company.hiringTier === "startup_intern"
                                ? "internship"
                                : "campus_drive",
                            applicationUrl: company.careersUrl,
                            notes: `Sector: ${company.sector}`,
                          })
                        }
                      >
                        <Plus className="h-3 w-3" />
                        Track Drive
                      </Button>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* TAB 1: Company-Pattern Playbooks & Readiness Kits */}
        <TabsContent value="playbooks" className="space-y-6 pt-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {playbooks.length > 0 && (
                <Select
                  value={activePlaybook?.id ?? ""}
                  onValueChange={(id) => {
                    const found = playbooks.find((p) => p.id === id);
                    if (found) {
                      setActivePlaybook(found);
                      setShowPlaybookForm(false);
                    }
                  }}
                >
                  <SelectTrigger className="w-64 bg-white">
                    <SelectValue placeholder="Saved playbooks" />
                  </SelectTrigger>
                  <SelectContent>
                    {playbooks.map((pb) => (
                      <SelectItem key={pb.id} value={pb.id}>
                        {pb.company_or_track} ({pb.completion_percentage}%)
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </div>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant={showPlaybookForm ? "outline" : "electric"}
                size="sm"
                onClick={() => setShowPlaybookForm((prev) => !prev)}
              >
                <Plus className="h-3.5 w-3.5" />
                {showPlaybookForm ? "View Saved Playbook" : "New Company Playbook"}
              </Button>
              {activePlaybook && !showPlaybookForm && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label="Delete playbook"
                  onClick={() =>
                    void handleDeleteRecord("playbook", activePlaybook.id)
                  }
                >
                  <Trash2 className="h-4 w-4 text-slate-400 hover:text-rose-600" />
                </Button>
              )}
            </div>
          </div>

          {showPlaybookForm || !activePlaybook ? (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Building2 className="h-5 w-5 text-electric-500" />
                  Generate Company-Pattern Readiness Kit
                </CardTitle>
                <CardDescription>
                  Get structured hiring round breakdowns, must-prepare topics,
                  representative interview questions, and a pre-drive sprint
                  checklist.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleGeneratePlaybook} className="space-y-5">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="pb-company">
                        Company Name or Hiring Pattern
                      </Label>
                      <Input
                        id="pb-company"
                        value={companyOrTrack}
                        onChange={(e) => setCompanyOrTrack(e.target.value)}
                        placeholder="e.g. TCS Prime, Amazon SDE, L&T Core GET, Siemens..."
                        maxLength={150}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="pb-role">Target Job Role</Label>
                      <Input
                        id="pb-role"
                        value={playbookRole}
                        onChange={(e) => setPlaybookRole(e.target.value)}
                        placeholder={activeBranch.targetRoles[0]}
                        maxLength={120}
                      />
                    </div>
                  </div>

                  {/* Quick Company/Pattern Chips */}
                  <div className="space-y-1.5">
                    <p className="text-xs font-medium text-slate-500">
                      Quick-fill common hiring patterns:
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {QUICK_COMPANY_PATTERNS.map((chip) => (
                        <button
                          key={chip}
                          type="button"
                          onClick={() => setCompanyOrTrack(chip)}
                          className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-electric-500 hover:bg-electric-50 transition-colors cursor-pointer"
                        >
                          {chip}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="pb-branch">Engineering Branch</Label>
                      <BranchSelect
                        id="pb-branch"
                        value={branchId}
                        onValueChange={handleBranchChange}
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="pb-resume" className="flex items-center gap-1.5">
                        <FileText className="h-3.5 w-3.5 text-electric-500" />
                        Match with Saved Resume (Optional)
                      </Label>
                      {savedResumes.length > 0 ? (
                        <Select
                          value={selectedResumeId}
                          onValueChange={setSelectedResumeId}
                        >
                          <SelectTrigger id="pb-resume">
                            <SelectValue placeholder="Choose resume" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="none">
                              No resume alignment
                            </SelectItem>
                            {savedResumes.map((r) => (
                              <SelectItem key={r.id} value={r.id}>
                                Align with: {r.title}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      ) : (
                        <div className="flex h-10 items-center justify-between rounded-lg border border-dashed border-slate-200 bg-slate-50 px-3 text-xs text-slate-500">
                          <span>No saved CV yet</span>
                          <Link
                            href="/dashboard/resume-builder"
                            className="font-semibold text-electric-500 hover:underline"
                          >
                            Build CV →
                          </Link>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label>Hiring Track Tier</Label>
                    <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                      {HIRING_TIERS.map((t) => {
                        const selected = hiringTier === t.id;
                        return (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() => setHiringTier(t.id)}
                            className={`rounded-xl border p-3 text-left transition-all cursor-pointer ${
                              selected
                                ? "border-electric-500 bg-electric-50/70 ring-1 ring-electric-500"
                                : "border-slate-200 bg-white hover:border-slate-300"
                            }`}
                          >
                            <p className="text-xs font-bold text-navy-900">
                              {t.label}
                            </p>
                            <p className="mt-1 text-[11px] text-slate-500 leading-relaxed">
                              {t.description}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="pb-jd">
                      Paste Job Description / Drive Notice (Optional)
                    </Label>
                    <textarea
                      id="pb-jd"
                      rows={3}
                      value={jobDescription}
                      onChange={(e) => setJobDescription(e.target.value)}
                      placeholder="Paste eligibility notes, required skills, or job description..."
                      className="w-full rounded-lg border border-slate-200 bg-white p-3 text-xs text-navy-900 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric-500/25"
                    />
                  </div>

                  <Button
                    type="submit"
                    variant="electric"
                    disabled={
                      !user.isAuthenticated || !geminiConfigured || isGenerating
                    }
                  >
                    <Sparkles className="h-4 w-4" />
                    {isGenerating
                      ? "Building Company Playbook..."
                      : "Generate Placement Playbook"}
                  </Button>
                </form>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-6">
              {/* Playbook Summary Banner */}
              <Card>
                <CardContent className="pt-6 space-y-4">
                  <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="electric" className="font-mono">
                          {resolveBranch(activePlaybook.engineering_branch).code}
                        </Badge>
                        <Badge variant="secondary">
                          {activePlaybook.target_role}
                        </Badge>
                      </div>
                      <h3 className="text-xl font-bold text-navy-900">
                        {activePlaybook.company_or_track}
                      </h3>
                      <p className="text-xs leading-relaxed text-slate-600 max-w-3xl">
                        {activePlaybook.overview}
                      </p>
                    </div>

                    <div className="flex flex-col gap-2 min-w-52">
                      <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3 space-y-1.5">
                        <div className="flex justify-between text-xs font-semibold text-navy-900">
                          <span>Sprint Readiness</span>
                          <span className="font-mono text-electric-500">
                            {activePlaybook.completion_percentage}%
                          </span>
                        </div>
                        <Progress value={activePlaybook.completion_percentage} />
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={isSavingApp}
                        onClick={() =>
                          void handleAddApplicationFromPlaybook(activePlaybook)
                        }
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Track Drive in Pipeline
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <div className="grid gap-6 lg:grid-cols-12">
                {/* Rounds & Likely Questions */}
                <div className="lg:col-span-8 space-y-6">
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2 text-base">
                        <Layers className="h-4 w-4 text-electric-500" />
                        Typical Selection Rounds
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      {activePlaybook.selection_rounds.map((rnd, idx) => (
                        <div
                          key={idx}
                          className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 space-y-2"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="text-sm font-bold text-navy-900">
                              {rnd.roundName}
                            </p>
                            <Badge variant="outline" className="text-[11px]">
                              {rnd.format}
                            </Badge>
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {rnd.focusTopics.map((topic, ti) => (
                              <Badge
                                key={ti}
                                variant="secondary"
                                className="text-[11px]"
                              >
                                {topic}
                              </Badge>
                            ))}
                          </div>
                          <p className="text-xs text-slate-600 leading-relaxed">
                            <span className="font-semibold text-navy-900">
                              Strategy:{" "}
                            </span>
                            {rnd.tips}
                          </p>
                        </div>
                      ))}
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2 text-base">
                        <Target className="h-4 w-4 text-electric-500" />
                        Representative Interview &amp; OA Questions
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      {activePlaybook.likely_questions.map((q, idx) => (
                        <div
                          key={idx}
                          className="rounded-xl border border-slate-200 bg-white p-4 space-y-1.5"
                        >
                          <Badge variant="electric" className="text-[10px]">
                            {q.category}
                          </Badge>
                          <p className="text-sm font-semibold text-navy-900">
                            {q.question}
                          </p>
                          <p className="text-xs text-slate-600 leading-relaxed">
                            <span className="font-semibold text-navy-900">
                              How to answer:{" "}
                            </span>
                            {q.strategy}
                          </p>
                        </div>
                      ))}

                      <div className="pt-2 flex flex-wrap gap-2">
                        <Button variant="electric" size="sm" asChild>
                          <Link href="/dashboard/mock-interview">
                            <Video className="h-3.5 w-3.5" />
                            Practice in AI Mock Interview
                          </Link>
                        </Button>
                        <Button variant="outline" size="sm" asChild>
                          <Link href="/dashboard/mock-tests">
                            <ClipboardCheck className="h-3.5 w-3.5" />
                            Drill Timed Mock Test
                          </Link>
                        </Button>
                        <Button variant="outline" size="sm" asChild>
                          <Link href="/dashboard/communication-coach">
                            <Mic className="h-3.5 w-3.5" />
                            Pitch in Comm Coach
                          </Link>
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Right Rail: Priority Topics + Prep Checklist */}
                <div className="lg:col-span-4 space-y-6">
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-base">
                        Must-Prepare Topics
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="flex flex-wrap gap-1.5">
                      {activePlaybook.must_prepare_topics.map((topic, idx) => (
                        <Badge key={idx} variant="secondary">
                          {topic}
                        </Badge>
                      ))}
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2 text-base">
                        <Award className="h-4 w-4 text-electric-500" />
                        Pre-Drive Sprint Checklist
                      </CardTitle>
                      <CardDescription>
                        Check off items as you complete your preparation.
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-2">
                      {activePlaybook.prep_checklist.map((item) => (
                        <div
                          key={item.id}
                          role="button"
                          tabIndex={0}
                          onClick={() =>
                            void handleTogglePlaybookItem(
                              activePlaybook.id,
                              item.id
                            )
                          }
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              void handleTogglePlaybookItem(
                                activePlaybook.id,
                                item.id
                              );
                            }
                          }}
                          className={`flex items-start gap-2.5 rounded-xl border p-3 cursor-pointer transition-colors ${
                            item.completed
                              ? "border-emerald-200 bg-emerald-50/40"
                              : "border-slate-200 bg-white hover:border-slate-300"
                          }`}
                        >
                          {item.completed ? (
                            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                          ) : (
                            <Circle className="h-4 w-4 text-slate-400 shrink-0 mt-0.5" />
                          )}
                          <span
                            className={`text-xs font-medium leading-snug ${
                              item.completed
                                ? "line-through text-slate-500"
                                : "text-navy-900"
                            }`}
                          >
                            {item.task}
                          </span>
                        </div>
                      ))}
                    </CardContent>
                  </Card>
                </div>
              </div>
            </div>
          )}
        </TabsContent>

        {/* TAB 2: Application & Interview Pipeline Tracker */}
        <TabsContent value="pipeline" className="space-y-6 pt-3">
          {/* Pipeline KPI Row */}
          <div className="grid gap-4 sm:grid-cols-4">
            <Card>
              <CardContent className="pt-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Total Tracked
                </p>
                <p className="mt-1 text-2xl font-bold font-mono text-navy-900">
                  {pipelineStats.total}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Applied
                </p>
                <p className="mt-1 text-2xl font-bold font-mono text-electric-500">
                  {pipelineStats.applied}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  OA &amp; Interviews
                </p>
                <p className="mt-1 text-2xl font-bold font-mono text-amber-600">
                  {pipelineStats.activeInterview}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Offers
                </p>
                <p className="mt-1 text-2xl font-bold font-mono text-emerald-600">
                  {pipelineStats.offers}
                </p>
              </CardContent>
            </Card>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  "all",
                  "saved",
                  "applied",
                  "oa_test",
                  "interviewing",
                  "offer",
                  "rejected",
                ] as const
              ).map((st) => (
                <Button
                  key={st}
                  size="sm"
                  variant={stageFilter === st ? "electric" : "outline"}
                  onClick={() => setStageFilter(st)}
                  className="text-xs"
                >
                  {st === "all" ? "All Drives" : STAGE_META[st].label}
                </Button>
              ))}
            </div>

            <Button
              type="button"
              variant={showAddApp ? "outline" : "electric"}
              size="sm"
              disabled={!user.isAuthenticated}
              onClick={() => setShowAddApp((prev) => !prev)}
            >
              <Plus className="h-3.5 w-3.5" />
              {showAddApp ? "Cancel" : "Add Application"}
            </Button>
          </div>

          {showAddApp && (
            <Card className="border-blue-200 bg-electric-50/30">
              <CardHeader className="pb-3">
                <CardTitle className="text-base">
                  Track New Job / Campus Drive
                </CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleCreateApplication} className="space-y-4">
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <div className="space-y-1">
                      <Label htmlFor="app-co">Company Name</Label>
                      <Input
                        id="app-co"
                        value={appCompany}
                        onChange={(e) => setAppCompany(e.target.value)}
                        placeholder="e.g. Bosch, Infosys, NVIDIA"
                        required
                      />
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor="app-role">Role Title</Label>
                      <Input
                        id="app-role"
                        value={appRole}
                        onChange={(e) => setAppRole(e.target.value)}
                        placeholder="e.g. Software Engineer Intern"
                        required
                      />
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor="app-type">Drive Type</Label>
                      <Select
                        value={appDriveType}
                        onValueChange={(v) =>
                          setAppDriveType(v as ApplicationDriveType)
                        }
                      >
                        <SelectTrigger id="app-type" className="bg-white">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="campus_drive">Campus Drive</SelectItem>
                          <SelectItem value="off_campus">Off-Campus</SelectItem>
                          <SelectItem value="internship">Internship</SelectItem>
                          <SelectItem value="referral">Referral</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor="app-stage">Current Stage</Label>
                      <Select
                        value={appStage}
                        onValueChange={(v) =>
                          setAppStage(v as ApplicationStage)
                        }
                      >
                        <SelectTrigger id="app-stage" className="bg-white">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {Object.entries(STAGE_META).map(([k, m]) => (
                            <SelectItem key={k} value={k}>
                              {m.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-3">
                    <div className="space-y-1">
                      <Label htmlFor="app-ctc">CTC / Stipend (Optional)</Label>
                      <Input
                        id="app-ctc"
                        value={appCtc}
                        onChange={(e) => setAppCtc(e.target.value)}
                        placeholder="e.g. 10 LPA or 35k/mo"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor="app-date">Deadline / Drive Date</Label>
                      <Input
                        id="app-date"
                        type="date"
                        value={appDeadline}
                        onChange={(e) => setAppDeadline(e.target.value)}
                      />
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor="app-url">Job Portal URL (Optional)</Label>
                      <Input
                        id="app-url"
                        value={appUrl}
                        onChange={(e) => setAppUrl(e.target.value)}
                        placeholder="https://careers..."
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <Label htmlFor="app-notes">Notes (Optional)</Label>
                    <Input
                      id="app-notes"
                      value={appNotes}
                      onChange={(e) => setAppNotes(e.target.value)}
                      placeholder="Shortlist criteria, referral contact, OA date..."
                    />
                  </div>

                  <Button
                    type="submit"
                    variant="electric"
                    size="sm"
                    disabled={isSavingApp}
                  >
                    {isSavingApp ? "Saving..." : "Save to Pipeline"}
                  </Button>
                </form>
              </CardContent>
            </Card>
          )}

          {filteredApplications.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center">
                <Briefcase className="mx-auto h-8 w-8 text-slate-400 mb-3" />
                <p className="text-sm font-semibold text-navy-900">
                  No applications match this filter yet
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Click <strong>Add Application</strong> or convert any generated
                  Company Playbook into a tracked drive.
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {filteredApplications.map((app) => {
                const stMeta = STAGE_META[app.stage];
                const checklist = Array.isArray(app.readiness_checklist)
                  ? app.readiness_checklist
                  : [];
                const doneCount = checklist.filter((c) => c.done).length;

                return (
                  <Card key={app.id}>
                    <CardHeader className="pb-3">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <Badge variant={stMeta.badgeVariant}>
                              {stMeta.label}
                            </Badge>
                            <Badge variant="outline" className="text-[11px]">
                              {DRIVE_LABELS[app.drive_type]}
                            </Badge>
                            {app.package_ctc && (
                              <Badge variant="secondary" className="font-mono text-[11px]">
                                {app.package_ctc}
                              </Badge>
                            )}
                          </div>
                          <CardTitle className="mt-2 text-base">
                            {app.company_name} — {app.role_title}
                          </CardTitle>
                          {app.deadline_date && (
                            <p className="mt-1 flex items-center gap-1 text-[11px] font-mono text-slate-500">
                              <Calendar className="h-3 w-3" />
                              Target Date: {app.deadline_date}
                            </p>
                          )}
                        </div>

                        <button
                          type="button"
                          aria-label="Delete application"
                          onClick={() =>
                            void handleDeleteRecord("application", app.id)
                          }
                          className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      {app.notes && (
                        <p className="text-xs text-slate-600 leading-relaxed">
                          {app.notes}
                        </p>
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <Select
                          value={app.stage}
                          onValueChange={(v) =>
                            void handleUpdateApplication(app.id, {
                              stage: v as ApplicationStage,
                            })
                          }
                        >
                          <SelectTrigger className="h-8 w-44 text-xs">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {Object.entries(STAGE_META).map(([k, m]) => (
                              <SelectItem key={k} value={k}>
                                Stage: {m.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>

                        {app.application_url && (
                          <a
                            href={
                              app.application_url.startsWith("http")
                                ? app.application_url
                                : `https://${app.application_url}`
                            }
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-semibold text-electric-500 hover:underline"
                          >
                            Job Link
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          </a>
                        )}
                      </div>

                      {checklist.length > 0 && (
                        <div className="space-y-1.5 border-t border-slate-100 pt-3">
                          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                            Drive Readiness ({doneCount}/{checklist.length})
                          </p>
                          {checklist.map((item) => (
                            <div
                              key={item.id}
                              role="button"
                              tabIndex={0}
                              onClick={() =>
                                void handleUpdateApplication(app.id, {
                                  toggleChecklistId: item.id,
                                })
                              }
                              onKeyDown={(e) => {
                                if (e.key === "Enter" || e.key === " ") {
                                  e.preventDefault();
                                  void handleUpdateApplication(app.id, {
                                    toggleChecklistId: item.id,
                                  });
                                }
                              }}
                              className="flex items-center gap-2 text-xs cursor-pointer text-slate-700 hover:text-navy-900"
                            >
                              {item.done ? (
                                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                              ) : (
                                <Circle className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                              )}
                              <span
                                className={
                                  item.done ? "line-through text-slate-400" : ""
                                }
                              >
                                {item.label}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
