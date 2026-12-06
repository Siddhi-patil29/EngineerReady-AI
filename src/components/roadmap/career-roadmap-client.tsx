"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Award,
  BookOpen,
  Calendar,
  CheckCircle2,
  Circle,
  Clock,
  Compass,
  FileText,
  Info,
  Layers,
  Loader2,
  Map as MapIcon,
  MessageSquarePlus,
  Plus,
  Sparkles,
  Target,
  Trash2,
  Wand2,
} from "lucide-react";
import { resolveBranch } from "@/data/branches";
import { BranchSelect } from "@/components/shared/branch-select";
import type { DashboardUserSummary } from "@/components/dashboard/topbar";
import type {
  RoadmapFocusTrack,
  RoadmapPhaseItem,
  RoadmapProjectBlueprint,
  RoadmapSkillItem,
  RoadmapTaskCategory,
  SkillChecklistStatus,
} from "@/lib/gemini/roadmap";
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

export interface CareerRoadmapRecord {
  id: string;
  title: string;
  engineering_branch: string;
  target_role: string;
  current_semester: number;
  graduation_year: number;
  weekly_hours: number;
  focus_track: RoadmapFocusTrack;
  milestones: RoadmapPhaseItem[];
  skill_checklist: RoadmapSkillItem[];
  project_ideas: RoadmapProjectBlueprint[];
  completion_percentage: number;
  ai_summary: string;
  model_used: string;
  created_at: string;
  updated_at: string;
}

interface CareerRoadmapClientProps {
  user: DashboardUserSummary;
  geminiConfigured: boolean;
  initialRoadmaps: CareerRoadmapRecord[];
  savedResumes: SavedResumeSummary[];
}

const PROMPT_TEMPLATES: { label: string; prompt: string }[] = [
  {
    label: "Product Backend SDE (16 wks)",
    prompt:
      "Build a 16-week placement roadmap to crack product SDE-1 / backend roles focusing on DSA in Java/C++, SQL/PostgreSQL, REST + Redis caching, and 2 deployable backend projects alongside Semester 6.",
  },
  {
    label: "Embedded & Robotics (ROS2)",
    prompt:
      "Design a hands-on roadmap for Embedded Systems, STM32/ESP32 firmware, C/C++, RTOS, and ROS2 autonomous robotics projects to land core robotics or IoT engineering roles.",
  },
  {
    label: "VLSI & RTL Design (ENTC)",
    prompt:
      "Create a 6-month VLSI front-end roadmap covering Digital Electronics, Verilog/SystemVerilog, static timing analysis, AMBA protocols, and FPGA/ASIC simulation projects for semiconductor drives.",
  },
  {
    label: "Core Mechanical + GATE",
    prompt:
      "Plan a semester-by-semester track balancing GATE Mechanical (Thermodynamics, SOM, Fluid Mechanics) with SolidWorks/ANSYS FEA portfolio projects for PSU and core manufacturing placements.",
  },
  {
    label: "AI / Data Engineer",
    prompt:
      "Generate a practical AI & Data Engineering roadmap covering Python, SQL optimization, PyTorch/RAG pipelines, Docker deployment, and end-to-end MLOps projects with 12 hrs/week.",
  },
];

const REFINE_QUICK_PROMPTS = [
  "Add a System Design & scalability module",
  "Make weekly tasks more hands-on project focused",
  "Include 2 cloud & Docker deployment milestones",
  "Add GATE / core fundamentals revision tasks",
];

const FOCUS_TRACKS: {
  id: RoadmapFocusTrack;
  label: string;
  description: string;
}[] = [
  {
    id: "campus_placement",
    label: "Campus Placement Ready",
    description: "Balanced core subjects, aptitude, projects & interview sprint.",
  },
  {
    id: "product_swe",
    label: "Product SWE & AI Track",
    description: "DSA mastery, system design, GitHub builds & cloud deployment.",
  },
  {
    id: "core_engineering",
    label: "Core Branch & PSU Track",
    description: "Domain simulation/CAD/VLSI tools, codes & core labs.",
  },
  {
    id: "higher_studies",
    label: "GATE / GRE & MS Research",
    description: "Deep theory revision, research capstone & technical certifications.",
  },
];

const CATEGORY_BADGES: Record<RoadmapTaskCategory, string> = {
  skill: "bg-blue-50 text-blue-700 border-blue-200",
  project: "bg-emerald-50 text-emerald-700 border-emerald-200",
  certification: "bg-indigo-50 text-indigo-700 border-indigo-200",
  placement: "bg-amber-50 text-amber-800 border-amber-200",
};

const SKILL_STATUS_CONFIG: Record<
  SkillChecklistStatus,
  { label: string; next: SkillChecklistStatus; pillClass: string }
> = {
  todo: {
    label: "To Learn",
    next: "in_progress",
    pillClass: "border-slate-200 bg-white text-slate-600",
  },
  in_progress: {
    label: "In Progress",
    next: "mastered",
    pillClass: "border-blue-300 bg-blue-50 text-blue-800",
  },
  mastered: {
    label: "Mastered",
    next: "todo",
    pillClass: "border-emerald-300 bg-emerald-50 text-emerald-800",
  },
};

export function CareerRoadmapClient({
  user,
  geminiConfigured,
  initialRoadmaps,
  savedResumes,
}: CareerRoadmapClientProps) {
  const initialBranchObj = resolveBranch(user.branchId);
  const defaultBranch = initialBranchObj.id;

  const [branchId, setBranchId] = useState(defaultBranch);
  const [targetRole, setTargetRole] = useState(
    user.targetRole || initialBranchObj.targetRoles[0] || "Graduate Engineer"
  );
  const [currentSemester, setCurrentSemester] = useState("5");
  const [graduationYear, setGraduationYear] = useState(
    String(user.graduationYear || 2027)
  );
  const [weeklyHours, setWeeklyHours] = useState("12");
  const [focusTrack, setFocusTrack] =
    useState<RoadmapFocusTrack>("campus_placement");
  const [selectedResumeId, setSelectedResumeId] = useState<string>(
    savedResumes[0]?.id ?? "none"
  );
  const [generationMode, setGenerationMode] = useState<"prompt" | "structured">(
    "prompt"
  );
  const [customPrompt, setCustomPrompt] = useState("");
  const [refinePrompt, setRefinePrompt] = useState("");
  const [showRefineBox, setShowRefineBox] = useState(false);

  const [roadmaps, setRoadmaps] =
    useState<CareerRoadmapRecord[]>(initialRoadmaps);
  const [activeRoadmap, setActiveRoadmap] =
    useState<CareerRoadmapRecord | null>(initialRoadmaps[0] ?? null);
  const [showBuilder, setShowBuilder] = useState(initialRoadmaps.length === 0);

  // Add custom task inline state per phase
  const [addingPhaseId, setAddingPhaseId] = useState<string | null>(null);
  const [newTaskTitle, setNewTaskTitle] = useState("");
  const [newTaskCategory, setNewTaskCategory] =
    useState<RoadmapTaskCategory>("skill");
  const [newTaskTarget, setNewTaskTarget] = useState("3 hrs/wk");

  const [isGenerating, setIsGenerating] = useState(false);
  const [isRefining, setIsRefining] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const activeBranch = resolveBranch(branchId);

  function handleBranchChange(nextId: string) {
    setBranchId(nextId);
    const found = resolveBranch(nextId);
    if (!user.targetRole) {
      setTargetRole(found.targetRoles[0] ?? "Graduate Engineer");
    }
  }

  async function handleGenerateRoadmap(e: React.FormEvent) {
    e.preventDefault();
    setErrorMessage(null);
    if (generationMode === "prompt" && customPrompt.trim().length < 10) {
      setErrorMessage(
        "Please write an AI prompt describing your goal, skills, or timeline (at least 10 characters), or pick one of the starter prompts."
      );
      return;
    }

    setIsGenerating(true);

    try {
      const res = await fetch("/api/career-roadmap", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "generate",
          generationMode,
          customPrompt: customPrompt.trim() || undefined,
          engineeringBranch: branchId,
          targetRole: targetRole.trim() || "Graduate Engineer",
          currentSemester: Number(currentSemester),
          graduationYear: Number(graduationYear),
          weeklyHours: Number(weeklyHours),
          focusTrack,
          resumeId: selectedResumeId !== "none" ? selectedResumeId : undefined,
        }),
      });
      const data = (await res.json()) as {
        roadmap?: CareerRoadmapRecord;
        error?: string;
      };

      if (!res.ok || !data.roadmap) {
        setErrorMessage(data.error || "Unable to generate Career Roadmap.");
        return;
      }

      setRoadmaps((prev) => [data.roadmap!, ...prev]);
      setActiveRoadmap(data.roadmap);
      setShowBuilder(false);
    } catch {
      setErrorMessage("Network error while generating Career Roadmap.");
    } finally {
      setIsGenerating(false);
    }
  }

  async function handleRefineRoadmap(e: React.FormEvent) {
    e.preventDefault();
    if (!activeRoadmap || isRefining) return;
    const trimmed = refinePrompt.trim();
    if (trimmed.length < 5) {
      setErrorMessage(
        "Please enter an AI instruction (at least 5 characters) to update this roadmap."
      );
      return;
    }

    setErrorMessage(null);
    setIsRefining(true);
    try {
      const res = await fetch("/api/career-roadmap", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "refine_with_prompt",
          roadmapId: activeRoadmap.id,
          refinePrompt: trimmed,
        }),
      });
      const data = (await res.json()) as {
        roadmap?: CareerRoadmapRecord;
        error?: string;
      };
      if (!res.ok || !data.roadmap) {
        setErrorMessage(
          data.error || "Failed to update roadmap with your AI prompt."
        );
        return;
      }
      setActiveRoadmap(data.roadmap);
      setRoadmaps((prev) =>
        prev.map((r) => (r.id === data.roadmap!.id ? data.roadmap! : r))
      );
      setRefinePrompt("");
      setShowRefineBox(false);
    } catch {
      setErrorMessage("Network error while updating roadmap with AI prompt.");
    } finally {
      setIsRefining(false);
    }
  }

  async function handleToggleTask(phaseId: string, taskId: string) {
    if (!activeRoadmap || isUpdating) return;
    setIsUpdating(true);
    try {
      const res = await fetch("/api/career-roadmap", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "toggle_task",
          roadmapId: activeRoadmap.id,
          phaseId,
          taskId,
        }),
      });
      const data = (await res.json()) as { roadmap?: CareerRoadmapRecord };
      if (res.ok && data.roadmap) {
        setActiveRoadmap(data.roadmap);
        setRoadmaps((prev) =>
          prev.map((r) => (r.id === data.roadmap!.id ? data.roadmap! : r))
        );
      }
    } finally {
      setIsUpdating(false);
    }
  }

  async function handleCycleSkill(
    skillId: string,
    nextStatus: SkillChecklistStatus
  ) {
    if (!activeRoadmap || isUpdating) return;
    setIsUpdating(true);
    try {
      const res = await fetch("/api/career-roadmap", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "toggle_skill",
          roadmapId: activeRoadmap.id,
          skillId,
          status: nextStatus,
        }),
      });
      const data = (await res.json()) as { roadmap?: CareerRoadmapRecord };
      if (res.ok && data.roadmap) {
        setActiveRoadmap(data.roadmap);
        setRoadmaps((prev) =>
          prev.map((r) => (r.id === data.roadmap!.id ? data.roadmap! : r))
        );
      }
    } finally {
      setIsUpdating(false);
    }
  }

  async function handleAddCustomTask(phaseId: string) {
    if (!activeRoadmap || !newTaskTitle.trim() || isUpdating) return;
    setIsUpdating(true);
    try {
      const res = await fetch("/api/career-roadmap", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "add_task",
          roadmapId: activeRoadmap.id,
          phaseId,
          title: newTaskTitle.trim(),
          category: newTaskCategory,
          weeklyTarget: newTaskTarget.trim() || "3 hrs/wk",
        }),
      });
      const data = (await res.json()) as { roadmap?: CareerRoadmapRecord };
      if (res.ok && data.roadmap) {
        setActiveRoadmap(data.roadmap);
        setRoadmaps((prev) =>
          prev.map((r) => (r.id === data.roadmap!.id ? data.roadmap! : r))
        );
        setNewTaskTitle("");
        setAddingPhaseId(null);
      }
    } finally {
      setIsUpdating(false);
    }
  }

  async function handleDeleteRoadmap(id: string) {
    setDeletingId(id);
    try {
      const res = await fetch(
        `/api/career-roadmap?id=${encodeURIComponent(id)}`,
        { method: "DELETE" }
      );
      if (res.ok) {
        const remaining = roadmaps.filter((r) => r.id !== id);
        setRoadmaps(remaining);
        if (activeRoadmap?.id === id) {
          setActiveRoadmap(remaining[0] ?? null);
          if (remaining.length === 0) setShowBuilder(true);
        }
      }
    } finally {
      setDeletingId(null);
    }
  }

  const totalTasksCount = activeRoadmap
    ? activeRoadmap.milestones.reduce((acc, m) => acc + m.tasks.length, 0)
    : 0;
  const completedTasksCount = activeRoadmap
    ? activeRoadmap.milestones.reduce(
        (acc, m) => acc + m.tasks.filter((t) => t.completed).length,
        0
      )
    : 0;

  return (
    <div className="space-y-6">
      {/* Guest & Env Notices */}
      {!user.isAuthenticated && (
        <div className="flex flex-col gap-3 rounded-xl border border-blue-200 bg-electric-50/80 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <Info className="h-5 w-5 text-electric-500 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-navy-900">
                Sign in to build &amp; track your Semester Career Roadmap
              </p>
              <p className="mt-0.5 text-xs text-slate-600">
                Save semester milestones, check off weekly tasks, and track
                role skill readiness in Supabase.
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
              personalized career roadmaps.
            </p>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <Badge variant="success" className="font-mono">
              Phase 6 • Live
            </Badge>
            <span className="text-xs font-medium text-slate-500">
              Module 05 • Semester Milestones &amp; Skill-Gap Planner
            </span>
          </div>
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-navy-900">
            Career Roadmap
          </h2>
          <p className="mt-1 text-sm text-slate-600 max-w-2xl">
            Semester-by-semester preparation milestones mapping core subjects,
            certifications, portfolio projects, and skill-gap execution targets.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {roadmaps.length > 0 && (
            <Select
              value={activeRoadmap?.id ?? ""}
              onValueChange={(id) => {
                const found = roadmaps.find((r) => r.id === id);
                if (found) {
                  setActiveRoadmap(found);
                  setShowBuilder(false);
                }
              }}
            >
              <SelectTrigger className="w-56">
                <SelectValue placeholder="Saved roadmaps" />
              </SelectTrigger>
              <SelectContent>
                {roadmaps.map((rm) => (
                  <SelectItem key={rm.id} value={rm.id}>
                    {rm.title} ({rm.completion_percentage}%)
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}

          <Button
            variant={showBuilder ? "outline" : "electric"}
            onClick={() => setShowBuilder((prev) => !prev)}
          >
            <Plus className="h-4 w-4" />
            {showBuilder ? "View Active Roadmap" : "New Roadmap"}
          </Button>

          {activeRoadmap && !showBuilder && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Delete active roadmap"
              disabled={deletingId === activeRoadmap.id}
              onClick={() => void handleDeleteRoadmap(activeRoadmap.id)}
            >
              <Trash2 className="h-4 w-4 text-slate-400 hover:text-rose-600" />
            </Button>
          )}
        </div>
      </div>

      {showBuilder || !activeRoadmap ? (
        <Card>
          <CardHeader>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <MapIcon className="h-5 w-5 text-electric-500" />
                  Generate Career Roadmap with AI
                </CardTitle>
                <CardDescription className="mt-1">
                  Write a natural-language prompt describing your goal or configure
                  structured semester settings — synced with your resume.
                </CardDescription>
              </div>

              <div className="inline-flex rounded-xl bg-slate-100 p-1 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setGenerationMode("prompt");
                    setErrorMessage(null);
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                    generationMode === "prompt"
                      ? "bg-white text-navy-900 shadow-xs"
                      : "text-slate-600 hover:text-navy-900"
                  }`}
                >
                  <Wand2 className="h-3.5 w-3.5 text-electric-500" />
                  AI Prompt Mode
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setGenerationMode("structured");
                    setErrorMessage(null);
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                    generationMode === "structured"
                      ? "bg-white text-navy-900 shadow-xs"
                      : "text-slate-600 hover:text-navy-900"
                  }`}
                >
                  <Layers className="h-3.5 w-3.5 text-electric-500" />
                  Structured Setup
                </button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleGenerateRoadmap} className="space-y-5">
              {generationMode === "prompt" ? (
                <>
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Label htmlFor="rm-ai-prompt" className="text-sm font-semibold text-navy-900">
                        Your Career Goal / Roadmap Prompt
                      </Label>
                      <span className="font-mono text-[11px] text-slate-400">
                        {customPrompt.length}/2000 chars
                      </span>
                    </div>
                    <textarea
                      id="rm-ai-prompt"
                      rows={4}
                      maxLength={2000}
                      value={customPrompt}
                      onChange={(e) => setCustomPrompt(e.target.value)}
                      placeholder="Example: Build a 5-month AI & Robotics placement roadmap starting from Semester 6 with ROS2, Python, Computer Vision projects, and core interview prep in 14 hours/week..."
                      className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-navy-900 placeholder:text-slate-400 focus:border-electric-500 focus:outline-none focus:ring-2 focus:ring-electric-500/20"
                    />
                    <div className="space-y-1.5 pt-1">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                        Quick Prompt Starters (click to autofill)
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {PROMPT_TEMPLATES.map((tpl) => (
                          <button
                            key={tpl.label}
                            type="button"
                            onClick={() => setCustomPrompt(tpl.prompt)}
                            className="rounded-full border border-blue-200 bg-electric-50/70 px-3 py-1 text-[11px] font-medium text-blue-700 hover:bg-electric-500 hover:text-white transition-colors cursor-pointer"
                          >
                            + {tpl.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-3">
                    <div className="space-y-1.5">
                      <Label htmlFor="rm-branch-prompt">Engineering Branch</Label>
                      <BranchSelect
                        id="rm-branch-prompt"
                        value={branchId}
                        onValueChange={handleBranchChange}
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="rm-hours-prompt">Study Hours / Week</Label>
                      <Input
                        id="rm-hours-prompt"
                        type="number"
                        min={3}
                        max={50}
                        value={weeklyHours}
                        onChange={(e) => setWeeklyHours(e.target.value)}
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="rm-resume-prompt" className="flex items-center gap-1.5">
                        <FileText className="h-3.5 w-3.5 text-electric-500" />
                        Saved Resume Context
                      </Label>
                      {savedResumes.length > 0 ? (
                        <Select
                          value={selectedResumeId}
                          onValueChange={setSelectedResumeId}
                        >
                          <SelectTrigger id="rm-resume-prompt">
                            <SelectValue placeholder="Choose resume" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="none">
                              Do not sync with resume
                            </SelectItem>
                            {savedResumes.map((r) => (
                              <SelectItem key={r.id} value={r.id}>
                                Bridge gaps in: {r.title}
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
                </>
              ) : (
                <>
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <div className="space-y-1.5">
                      <Label htmlFor="rm-branch">Engineering Branch</Label>
                      <BranchSelect
                        id="rm-branch"
                        value={branchId}
                        onValueChange={handleBranchChange}
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="rm-sem">Current Semester</Label>
                      <Select
                        value={currentSemester}
                        onValueChange={setCurrentSemester}
                      >
                        <SelectTrigger id="rm-sem">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                            <SelectItem key={s} value={String(s)}>
                              Semester {s}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="rm-grad">Graduation Year</Label>
                      <Input
                        id="rm-grad"
                        type="number"
                        min={2020}
                        max={2040}
                        value={graduationYear}
                        onChange={(e) => setGraduationYear(e.target.value)}
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="rm-hours">Study Hours / Week</Label>
                      <Input
                        id="rm-hours"
                        type="number"
                        min={3}
                        max={50}
                        value={weeklyHours}
                        onChange={(e) => setWeeklyHours(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="rm-role">Target Engineering Role</Label>
                      <Input
                        id="rm-role"
                        value={targetRole}
                        onChange={(e) => setTargetRole(e.target.value)}
                        placeholder={activeBranch.targetRoles[0]}
                      />
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {activeBranch.targetRoles.map((role) => (
                          <button
                            key={role}
                            type="button"
                            onClick={() => setTargetRole(role)}
                            className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-medium text-slate-600 hover:border-electric-500 hover:text-navy-900"
                          >
                            {role}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="rm-resume" className="flex items-center gap-1.5">
                        <FileText className="h-3.5 w-3.5 text-electric-500" />
                        Sync with Saved Resume (Optional)
                      </Label>
                      {savedResumes.length > 0 ? (
                        <Select
                          value={selectedResumeId}
                          onValueChange={setSelectedResumeId}
                        >
                          <SelectTrigger id="rm-resume">
                            <SelectValue placeholder="Choose resume" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="none">
                              Do not sync with resume
                            </SelectItem>
                            {savedResumes.map((r) => (
                              <SelectItem key={r.id} value={r.id}>
                                Bridge gaps in: {r.title}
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
                    <Label>Preparation Track</Label>
                    <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                      {FOCUS_TRACKS.map((tr) => {
                        const selected = focusTrack === tr.id;
                        return (
                          <button
                            key={tr.id}
                            type="button"
                            onClick={() => setFocusTrack(tr.id)}
                            className={`rounded-xl border p-3 text-left transition-all cursor-pointer ${
                              selected
                                ? "border-electric-500 bg-electric-50/70 ring-1 ring-electric-500"
                                : "border-slate-200 bg-white hover:border-slate-300"
                            }`}
                          >
                            <p className="text-xs font-bold text-navy-900">
                              {tr.label}
                            </p>
                            <p className="mt-1 text-[11px] text-slate-500 leading-relaxed">
                              {tr.description}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="rm-structured-notes">
                      Additional AI Prompt / Custom Constraints (Optional)
                    </Label>
                    <textarea
                      id="rm-structured-notes"
                      rows={2}
                      maxLength={2000}
                      value={customPrompt}
                      onChange={(e) => setCustomPrompt(e.target.value)}
                      placeholder="Optional: Mention specific companies, languages, exams (GATE/GRE), or topics to prioritize or skip..."
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-navy-900 placeholder:text-slate-400 focus:border-electric-500 focus:outline-none focus:ring-2 focus:ring-electric-500/20"
                    />
                  </div>
                </>
              )}

              {errorMessage && (
                <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800">
                  {errorMessage}
                </div>
              )}

              <Button
                type="submit"
                variant="electric"
                disabled={
                  !user.isAuthenticated || !geminiConfigured || isGenerating
                }
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Generating Personalized Roadmap...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    {generationMode === "prompt"
                      ? "Generate Roadmap from AI Prompt"
                      : "Generate Semester Roadmap"}
                  </>
                )}
              </Button>
            </form>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          {/* Progress Overview Banner + AI Prompt Refiner */}
          <Card className="border-navy-900/10 bg-white">
            <CardContent className="pt-6 space-y-4">
              <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="electric" className="font-mono">
                      Sem {activeRoadmap.current_semester} → Class of{" "}
                      {activeRoadmap.graduation_year}
                    </Badge>
                    <Badge variant="secondary" className="font-mono">
                      <Clock className="h-3 w-3 mr-1" />
                      {activeRoadmap.weekly_hours} hrs/week
                    </Badge>
                    <Badge variant="outline">
                      Target: {activeRoadmap.target_role}
                    </Badge>
                  </div>
                  <h3 className="text-xl font-bold text-navy-900">
                    {activeRoadmap.title}
                  </h3>
                  <p className="text-xs leading-relaxed text-slate-600 max-w-3xl">
                    {activeRoadmap.ai_summary}
                  </p>
                  <div className="pt-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setShowRefineBox((prev) => !prev);
                        setErrorMessage(null);
                      }}
                    >
                      <MessageSquarePlus className="h-3.5 w-3.5 text-electric-500" />
                      {showRefineBox
                        ? "Close AI Prompt Editor"
                        : "Refine Roadmap with AI Prompt"}
                    </Button>
                  </div>
                </div>

                <div className="min-w-48 rounded-xl border border-slate-200 bg-slate-50/80 p-3.5 space-y-2">
                  <div className="flex items-center justify-between text-xs font-semibold text-navy-900">
                    <span>Overall Progress</span>
                    <span className="font-mono text-electric-500">
                      {activeRoadmap.completion_percentage}%
                    </span>
                  </div>
                  <Progress value={activeRoadmap.completion_percentage} />
                  <p className="text-[11px] text-slate-500">
                    {completedTasksCount}/{totalTasksCount} milestone tasks done
                  </p>
                </div>
              </div>

              {showRefineBox && (
                <form
                  onSubmit={handleRefineRoadmap}
                  className="rounded-xl border border-blue-200 bg-electric-50/50 p-4 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Label
                      htmlFor="rm-refine-prompt"
                      className="text-xs font-bold text-navy-900 flex items-center gap-1.5"
                    >
                      <Wand2 className="h-3.5 w-3.5 text-electric-500" />
                      Ask AI to Update This Roadmap (Completed progress is preserved)
                    </Label>
                  </div>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <Input
                      id="rm-refine-prompt"
                      value={refinePrompt}
                      onChange={(e) => setRefinePrompt(e.target.value)}
                      placeholder="e.g. Add a 4-week Kubernetes & AWS project phase, or shift Phase 2 toward VLSI verification..."
                      className="bg-white text-xs"
                    />
                    <Button
                      type="submit"
                      variant="electric"
                      size="sm"
                      disabled={!geminiConfigured || isRefining}
                      className="shrink-0"
                    >
                      {isRefining ? (
                        <>
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          Updating...
                        </>
                      ) : (
                        <>
                          <Sparkles className="h-3.5 w-3.5" />
                          Apply Prompt
                        </>
                      )}
                    </Button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {REFINE_QUICK_PROMPTS.map((q) => (
                      <button
                        key={q}
                        type="button"
                        onClick={() => setRefinePrompt(q)}
                        className="rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-[11px] font-medium text-slate-600 hover:border-electric-500 hover:text-navy-900 cursor-pointer"
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                </form>
              )}

              {errorMessage && (
                <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800">
                  {errorMessage}
                </div>
              )}
            </CardContent>
          </Card>

          <div className="grid gap-6 lg:grid-cols-12">
            {/* Semester Milestone Phases */}
            <div className="lg:col-span-8 space-y-4">
              {activeRoadmap.milestones.map((phase, pIdx) => {
                const doneCount = phase.tasks.filter((t) => t.completed).length;
                return (
                  <Card key={phase.id}>
                    <CardHeader className="pb-3">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <Badge variant="secondary" className="font-mono text-[11px]">
                              <Calendar className="h-3 w-3 mr-1" />
                              {phase.timeframe}
                            </Badge>
                            <span className="text-xs font-medium text-slate-500">
                              Stage 0{pIdx + 1} • {phase.theme}
                            </span>
                          </div>
                          <CardTitle className="mt-1.5 text-base">
                            {phase.phaseTitle}
                          </CardTitle>
                        </div>

                        <Badge variant="electric" className="font-mono">
                          {doneCount}/{phase.tasks.length}
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-2.5">
                      {phase.tasks.map((task) => (
                        <div
                          key={task.id}
                          onClick={() =>
                            void handleToggleTask(phase.id, task.id)
                          }
                          role="button"
                          tabIndex={0}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              void handleToggleTask(phase.id, task.id);
                            }
                          }}
                          className={`flex items-start justify-between gap-3 rounded-xl border p-3 transition-all cursor-pointer ${
                            task.completed
                              ? "border-emerald-200 bg-emerald-50/40"
                              : "border-slate-200 bg-white hover:border-slate-300"
                          }`}
                        >
                          <div className="flex items-start gap-2.5 min-w-0">
                            {task.completed ? (
                              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                            ) : (
                              <Circle className="h-4 w-4 text-slate-400 shrink-0 mt-0.5" />
                            )}
                            <span
                              className={`text-xs sm:text-sm font-medium leading-snug ${
                                task.completed
                                  ? "line-through text-slate-500"
                                  : "text-navy-900"
                              }`}
                            >
                              {task.title}
                            </span>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <span
                              className={`rounded-md border px-2 py-0.5 text-[10px] font-semibold capitalize ${
                                CATEGORY_BADGES[task.category]
                              }`}
                            >
                              {task.category}
                            </span>
                            <span className="hidden sm:inline font-mono text-[11px] text-slate-500">
                              {task.weeklyTarget}
                            </span>
                          </div>
                        </div>
                      ))}

                      {addingPhaseId === phase.id ? (
                        <div className="rounded-xl border border-blue-200 bg-electric-50/40 p-3 space-y-2.5">
                          <div className="grid gap-2 sm:grid-cols-12">
                            <Input
                              className="sm:col-span-6 h-8 text-xs bg-white"
                              placeholder="Enter custom task milestone..."
                              value={newTaskTitle}
                              onChange={(e) => setNewTaskTitle(e.target.value)}
                            />
                            <Select
                              value={newTaskCategory}
                              onValueChange={(v) =>
                                setNewTaskCategory(v as RoadmapTaskCategory)
                              }
                            >
                              <SelectTrigger className="sm:col-span-3 h-8 text-xs bg-white">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="skill">Skill</SelectItem>
                                <SelectItem value="project">Project</SelectItem>
                                <SelectItem value="certification">
                                  Certification
                                </SelectItem>
                                <SelectItem value="placement">
                                  Placement
                                </SelectItem>
                              </SelectContent>
                            </Select>
                            <Input
                              className="sm:col-span-3 h-8 text-xs bg-white"
                              placeholder="e.g. 4 hrs/wk"
                              value={newTaskTarget}
                              onChange={(e) => setNewTaskTarget(e.target.value)}
                            />
                          </div>
                          <div className="flex justify-end gap-2">
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => setAddingPhaseId(null)}
                              className="h-7 text-xs"
                            >
                              Cancel
                            </Button>
                            <Button
                              type="button"
                              variant="electric"
                              size="sm"
                              disabled={!newTaskTitle.trim() || isUpdating}
                              onClick={() => void handleAddCustomTask(phase.id)}
                              className="h-7 text-xs"
                            >
                              Add Milestone Task
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setAddingPhaseId(phase.id);
                            setNewTaskTitle("");
                          }}
                          className="text-xs text-slate-600 hover:text-navy-900"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          Add Custom Milestone Task
                        </Button>
                      )}
                    </CardContent>
                  </Card>
                );
              })}
            </div>

            {/* Right Sidebar: Skill-Gap Checklist & Portfolio Blueprints */}
            <div className="lg:col-span-4 space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Target className="h-4 w-4 text-electric-500" />
                    Role Skill-Gap Checklist
                  </CardTitle>
                  <CardDescription>
                    Click any skill pill to update status (To Learn → In Progress → Mastered).
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-2.5">
                  {activeRoadmap.skill_checklist.map((sk) => {
                    const cfg = SKILL_STATUS_CONFIG[sk.status];
                    return (
                      <div
                        key={sk.id}
                        className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-navy-900 truncate">
                            {sk.skill}
                          </p>
                          <p className="text-[10px] text-slate-500">
                            {sk.priority === "must_have"
                              ? "Core Required"
                              : "Bonus Advantage"}
                          </p>
                        </div>

                        <button
                          type="button"
                          disabled={isUpdating}
                          onClick={() => void handleCycleSkill(sk.id, cfg.next)}
                          className={`shrink-0 rounded-md border px-2 py-1 text-[11px] font-semibold cursor-pointer transition-colors ${cfg.pillClass}`}
                        >
                          {cfg.label}
                        </button>
                      </div>
                    );
                  })}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Layers className="h-4 w-4 text-electric-500" />
                    Recommended Portfolio Projects
                  </CardTitle>
                  <CardDescription>
                    High-signal builds aligned with your {activeRoadmap.target_role} track.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  {activeRoadmap.project_ideas.map((proj, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-1.5"
                    >
                      <div className="flex items-start gap-2">
                        <Award className="h-4 w-4 text-electric-500 shrink-0 mt-0.5" />
                        <p className="text-xs font-bold text-navy-900">
                          {proj.title}
                        </p>
                      </div>
                      <p className="text-[11px] font-mono text-slate-600">
                        Stack: {proj.stack}
                      </p>
                      <p className="text-xs text-slate-600 leading-relaxed flex items-start gap-1.5">
                        <BookOpen className="h-3.5 w-3.5 text-slate-400 shrink-0 mt-0.5" />
                        <span>{proj.outcome}</span>
                      </p>
                    </div>
                  ))}

                  <div className="pt-1">
                    <Button variant="outline" size="sm" className="w-full" asChild>
                      <Link href="/dashboard/resume-builder">
                        <Compass className="h-3.5 w-3.5" />
                        Add Completed Projects to CV
                      </Link>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
