"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  FileText,
  Info,
  Loader2,
  Palette,
  Plus,
  Printer,
  Save,
  Sparkles,
  Trash2,
  Wand2,
  X,
} from "lucide-react";
import { ENGINEERING_BRANCHES } from "@/data/branches";
import type {
  ResumeAccentColor,
  ResumeAtsFeedback,
  ResumeContactInfo,
  ResumeEducationItem,
  ResumeExperienceItem,
  ResumeFontOption,
  ResumeProjectItem,
  ResumeSkillGroup,
  ResumeSuggestField,
  ResumeSuggestionResult,
  ResumeTemplateId,
} from "@/lib/gemini/resume";
import {
  RESUME_ACCENTS,
  RESUME_FONTS,
  RESUME_TEMPLATES,
  ResumePreviewSheet,
} from "@/components/resume/resume-preview-sheet";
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

export interface ResumeRecord {
  id: string;
  title: string;
  engineering_branch: string;
  target_role: string;
  contact_info: ResumeContactInfo;
  summary: string;
  education: ResumeEducationItem[];
  skills: ResumeSkillGroup[];
  projects: ResumeProjectItem[];
  experience: ResumeExperienceItem[];
  achievements: string[];
  ats_score: number | null;
  ats_feedback: ResumeAtsFeedback | null;
  model_used: string | null;
  created_at: string;
  updated_at: string;
}

interface ResumeBuilderClientProps {
  user: DashboardUserSummary;
  geminiConfigured: boolean;
  initialResumes: ResumeRecord[];
}

function createStarterState(user: DashboardUserSummary) {
  const branch =
    ENGINEERING_BRANCHES.find((b) => b.id === user.branchId) ??
    ENGINEERING_BRANCHES[0];
  return {
    id: null as string | null,
    title: `${branch.code} Placement Resume`,
    engineeringBranch: branch.id,
    targetRole: user.targetRole || branch.targetRoles[0] || "Graduate Engineer",
    contactInfo: {
      fullName: user.isAuthenticated ? user.fullName : "Your Full Name",
      email: user.email ?? "you@university.edu",
      phone: "",
      location: "",
      linkedin: "",
      githubOrPortfolio: "",
      photoDataUrl: "",
      showPhoto: false,
      templateId: "classic-ats" as ResumeTemplateId,
      fontFamily: "jakarta" as ResumeFontOption,
      accentColor: "navy" as ResumeAccentColor,
    },
    summary: "",
    education: [
      {
        institution: "",
        degree: "B.Tech / B.E.",
        branch: branch.name,
        graduationYear: String(user.graduationYear || 2027),
        cgpa: "",
      },
    ],
    skills: [
      {
        category: "Core Engineering",
        items: branch.coreSubjects.slice(0, 3).join(", "),
      },
      {
        category: "Tools & Technologies",
        items: branch.toolsAndStandards.join(", "),
      },
    ],
    projects: [
      {
        title: "",
        techOrTools: "",
        duration: "",
        bullets: [""],
      },
    ],
    experience: [] as ResumeExperienceItem[],
    achievementsText: "",
    atsScore: null as number | null,
    atsFeedback: null as ResumeAtsFeedback | null,
  };
}

export function ResumeBuilderClient({
  user,
  geminiConfigured,
  initialResumes,
}: ResumeBuilderClientProps) {
  const router = useRouter();
  const [resumes, setResumes] = useState<ResumeRecord[]>(initialResumes);

  function loadRecordIntoForm(rec: ResumeRecord) {
    return {
      id: rec.id,
      title: rec.title,
      engineeringBranch: rec.engineering_branch,
      targetRole: rec.target_role,
      contactInfo: {
        fullName: rec.contact_info?.fullName ?? "",
        email: rec.contact_info?.email ?? "",
        phone: rec.contact_info?.phone ?? "",
        location: rec.contact_info?.location ?? "",
        linkedin: rec.contact_info?.linkedin ?? "",
        githubOrPortfolio: rec.contact_info?.githubOrPortfolio ?? "",
        photoDataUrl: rec.contact_info?.photoDataUrl ?? "",
        showPhoto: Boolean(rec.contact_info?.showPhoto),
        templateId: rec.contact_info?.templateId ?? "classic-ats",
        fontFamily: rec.contact_info?.fontFamily ?? "jakarta",
        accentColor: rec.contact_info?.accentColor ?? "navy",
      },
      summary: rec.summary ?? "",
      education: Array.isArray(rec.education) ? rec.education : [],
      skills: Array.isArray(rec.skills) ? rec.skills : [],
      projects: Array.isArray(rec.projects) ? rec.projects : [],
      experience: Array.isArray(rec.experience) ? rec.experience : [],
      achievementsText: Array.isArray(rec.achievements)
        ? rec.achievements.join("\n")
        : "",
      atsScore: rec.ats_score,
      atsFeedback: rec.ats_feedback,
    };
  }

  const initialState = initialResumes[0]
    ? loadRecordIntoForm(initialResumes[0])
    : createStarterState(user);

  const [activeId, setActiveId] = useState<string | null>(initialState.id);
  const [title, setTitle] = useState(initialState.title);
  const [branchId, setBranchId] = useState(initialState.engineeringBranch);
  const [targetRole, setTargetRole] = useState(initialState.targetRole);
  const [contactInfo, setContactInfo] = useState<ResumeContactInfo>(
    initialState.contactInfo
  );
  const [summary, setSummary] = useState(initialState.summary);
  const [education, setEducation] = useState<ResumeEducationItem[]>(
    initialState.education
  );
  const [skills, setSkills] = useState<ResumeSkillGroup[]>(initialState.skills);
  const [projects, setProjects] = useState<ResumeProjectItem[]>(
    initialState.projects
  );
  const [experience, setExperience] = useState<ResumeExperienceItem[]>(
    initialState.experience
  );
  const [achievementsText, setAchievementsText] = useState(
    initialState.achievementsText
  );
  const [jobDescription, setJobDescription] = useState("");

  const [atsScore, setAtsScore] = useState<number | null>(initialState.atsScore);
  const [atsFeedback, setAtsFeedback] = useState<ResumeAtsFeedback | null>(
    initialState.atsFeedback
  );

  const [rightTab, setRightTab] = useState<"preview" | "audit">("preview");
  const [isSaving, setIsSaving] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [suggestingKey, setSuggestingKey] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  function applyState(state: ReturnType<typeof createStarterState>) {
    setActiveId(state.id);
    setTitle(state.title);
    setBranchId(state.engineeringBranch);
    setTargetRole(state.targetRole);
    setContactInfo(state.contactInfo);
    setSummary(state.summary);
    setEducation(state.education);
    setSkills(state.skills);
    setProjects(state.projects);
    setExperience(state.experience);
    setAchievementsText(state.achievementsText);
    setAtsScore(state.atsScore);
    setAtsFeedback(state.atsFeedback);
  }

  function handleSelectResume(id: string) {
    const found = resumes.find((r) => r.id === id);
    if (!found) return;
    setErrorMessage(null);
    setStatusMessage(null);
    applyState(loadRecordIntoForm(found));
  }

  function handleCreateNew() {
    setErrorMessage(null);
    setStatusMessage(null);
    applyState(createStarterState(user));
  }

  async function submitResume(action: "save" | "analyze") {
    setErrorMessage(null);
    setStatusMessage(null);

    if (!user.isAuthenticated) {
      setErrorMessage("Please sign in to save and audit resumes.");
      return;
    }

    if (action === "save") setIsSaving(true);
    else setIsAnalyzing(true);

    try {
      const achievements = achievementsText
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean);

      const res = await fetch("/api/resume-builder", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          id: activeId,
          title,
          engineeringBranch: branchId,
          targetRole,
          contactInfo,
          summary,
          education,
          skills,
          projects: projects.map((p) => ({
            ...p,
            bullets: p.bullets.map((b) => b.trim()).filter(Boolean),
          })),
          experience: experience.map((ex) => ({
            ...ex,
            bullets: ex.bullets.map((b) => b.trim()).filter(Boolean),
          })),
          achievements,
          jobDescription: action === "analyze" ? jobDescription : undefined,
        }),
      });

      const payload = (await res.json()) as {
        resume?: ResumeRecord;
        error?: string;
      };

      if (!res.ok || !payload.resume) {
        setErrorMessage(payload.error ?? "Resume request failed.");
        return;
      }

      const saved = payload.resume;
      setActiveId(saved.id);
      setAtsScore(saved.ats_score);
      setAtsFeedback(saved.ats_feedback);
      setResumes((prev) => {
        const exists = prev.some((item) => item.id === saved.id);
        return exists
          ? prev.map((item) => (item.id === saved.id ? saved : item))
          : [saved, ...prev];
      });

      if (action === "analyze") {
        setRightTab("audit");
        setStatusMessage("ATS audit completed and saved.");
      } else {
        setStatusMessage("Resume draft saved to Supabase.");
      }
      router.refresh();
    } catch {
      setErrorMessage("Network error while saving or auditing resume.");
    } finally {
      setIsSaving(false);
      setIsAnalyzing(false);
    }
  }

  async function handleDeleteActive() {
    if (!activeId) return;
    setIsDeleting(true);
    setErrorMessage(null);
    try {
      const res = await fetch(
        `/api/resume-builder?id=${encodeURIComponent(activeId)}`,
        { method: "DELETE" }
      );
      if (!res.ok) {
        setErrorMessage("Failed to delete resume.");
        return;
      }
      const remaining = resumes.filter((r) => r.id !== activeId);
      setResumes(remaining);
      if (remaining[0]) {
        applyState(loadRecordIntoForm(remaining[0]));
      } else {
        applyState(createStarterState(user));
      }
      router.refresh();
    } catch {
      setErrorMessage("Network error while deleting resume.");
    } finally {
      setIsDeleting(false);
    }
  }

  function handlePhotoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setErrorMessage("Please select a PNG, JPG, or WebP image file.");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const size = 256;
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);

        const dataUrl = canvas.toDataURL("image/jpeg", 0.85);
        setContactInfo((prev) => ({
          ...prev,
          photoDataUrl: dataUrl,
          showPhoto: true,
        }));
        setErrorMessage(null);
        setStatusMessage("Profile photo added. Choose a template and click Save Draft to keep it.");
      };
      img.onerror = () => setErrorMessage("Could not process selected image.");
      img.src = String(reader.result || "");
    };
    reader.readAsDataURL(file);
  }

  async function requestAiSuggestion(
    field: ResumeSuggestField,
    key: string,
    itemIndex = 0
  ) {
    setErrorMessage(null);
    setStatusMessage(null);

    if (!user.isAuthenticated) {
      setErrorMessage("Please sign in to use AI Resume suggestions.");
      return;
    }
    if (!geminiConfigured) {
      setErrorMessage("GEMINI_API_KEY is required on the server for AI suggestions.");
      return;
    }

    setSuggestingKey(key);
    try {
      const res = await fetch("/api/resume-builder", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "suggest",
          field,
          itemIndex,
          engineeringBranch: branchId,
          targetRole,
          summary,
          skills,
          projects,
          experience,
          jobDescription,
        }),
      });
      const data = (await res.json()) as {
        suggestion?: ResumeSuggestionResult;
        error?: string;
      };
      if (!res.ok || !data.suggestion) {
        setErrorMessage(data.error ?? "AI suggestion failed.");
        return;
      }

      const s = data.suggestion;
      if (s.field === "summary" && s.summary) {
        setSummary(s.summary);
        setStatusMessage("AI suggested a tailored summary—review & Save Draft.");
      } else if (s.field === "skills" && s.suggestedSkills) {
        setSkills((prev) => [
          ...prev,
          {
            category: s.skillCategory || "Recommended Role Skills",
            items: s.suggestedSkills!,
          },
        ]);
        setStatusMessage("Added AI-suggested role skills group.");
      } else if (s.field === "project_bullets" && s.bullets?.length) {
        setProjects((prev) =>
          prev.map((proj, idx) =>
            idx === itemIndex ? { ...proj, bullets: s.bullets! } : proj
          )
        );
        setStatusMessage(`Polished bullets for Project #${itemIndex + 1}.`);
      } else if (s.field === "experience_bullets" && s.bullets?.length) {
        setExperience((prev) =>
          prev.map((ex, idx) =>
            idx === itemIndex ? { ...ex, bullets: s.bullets! } : ex
          )
        );
        setStatusMessage(`Polished bullets for Experience #${itemIndex + 1}.`);
      }
    } catch {
      setErrorMessage("Network error while generating AI suggestion.");
    } finally {
      setSuggestingKey(null);
    }
  }

  function handleInsertKeyword(kw: string) {
    setSkills((prev) => {
      if (prev.length === 0) {
        return [{ category: "Target Role Keywords", items: kw }];
      }
      const lastIdx = prev.length - 1;
      const existing = prev[lastIdx].items;
      if (existing.toLowerCase().includes(kw.toLowerCase())) {
        return prev;
      }
      const next = [...prev];
      next[lastIdx] = {
        ...next[lastIdx],
        items: existing.trim() ? `${existing.trim()}, ${kw}` : kw,
      };
      return next;
    });
    setStatusMessage(`Inserted "${kw}" into your Skills section.`);
  }

  const achievementsList = achievementsText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="electric" className="font-mono">
              Module 03 • Phase 4
            </Badge>
            <Badge variant={geminiConfigured ? "success" : "warning"}>
              {geminiConfigured ? "ATS AI Auditor Ready" : "Gemini Key Needed"}
            </Badge>
          </div>
          <h2 className="text-2xl font-bold tracking-tight text-navy-900">
            AI Resume and CV Builder
          </h2>
          <p className="text-sm text-slate-600 max-w-2xl">
            Build clean, single-column ATS engineering resumes, audit against
            role keywords, and export directly to PDF.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {resumes.length > 0 && (
            <Select
              value={activeId ?? "new"}
              onValueChange={(val) => {
                if (val !== "new") handleSelectResume(val);
              }}
            >
              <SelectTrigger className="w-52">
                <SelectValue placeholder="Saved versions" />
              </SelectTrigger>
              <SelectContent>
                {resumes.map((r) => (
                  <SelectItem key={r.id} value={r.id}>
                    {r.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
          <Button type="button" variant="outline" size="sm" onClick={handleCreateNew}>
            <Plus className="h-3.5 w-3.5" />
            New Version
          </Button>
          {activeId && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Delete active resume"
              disabled={isDeleting}
              onClick={handleDeleteActive}
            >
              {isDeleting ? (
                <Loader2 className="h-4 w-4 animate-spin text-slate-400" />
              ) : (
                <Trash2 className="h-4 w-4 text-slate-400 hover:text-red-600" />
              )}
            </Button>
          )}
        </div>
      </div>

      {!user.isAuthenticated && (
        <div className="flex flex-col gap-3 rounded-xl border border-blue-200 bg-electric-50 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5 text-xs text-navy-900">
            <Info className="h-4 w-4 text-electric-500 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">Sign in to save versions &amp; run ATS audits</p>
              <p className="mt-0.5 text-slate-600">
                You can preview and print the resume layout now, or sign in to
                save drafts and receive Gemini ATS scoring.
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

      {/* Two-Column Studio */}
      <div className="grid gap-6 xl:grid-cols-12">
        {/* Left: Structured Editor */}
        <div className="xl:col-span-6 space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle className="text-lg">Resume Editor</CardTitle>
                  <CardDescription>
                    Edit sections below; the ATS preview updates live.
                  </CardDescription>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={isSaving || isAnalyzing || !user.isAuthenticated}
                    onClick={() => submitResume("save")}
                  >
                    {isSaving ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        Saving...
                      </>
                    ) : (
                      <>
                        <Save className="h-3.5 w-3.5" />
                        Save Draft
                      </>
                    )}
                  </Button>
                  <Button
                    type="button"
                    variant="electric"
                    size="sm"
                    disabled={
                      isAnalyzing ||
                      isSaving ||
                      !user.isAuthenticated ||
                      !geminiConfigured
                    }
                    onClick={() => submitResume("analyze")}
                  >
                    {isAnalyzing ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        Auditing...
                      </>
                    ) : (
                      <>
                        <Sparkles className="h-3.5 w-3.5" />
                        AI ATS Audit
                      </>
                    )}
                  </Button>
                </div>
              </div>
            </CardHeader>

            <CardContent className="space-y-4">
              {errorMessage && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800"
                >
                  <AlertCircle className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />
                  <span>{errorMessage}</span>
                </div>
              )}

              {statusMessage && (
                <div
                  role="status"
                  className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800"
                >
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>{statusMessage}</span>
                </div>
              )}

              <Tabs defaultValue="basics">
                <TabsList className="grid w-full grid-cols-5 h-auto p-1">
                  <TabsTrigger value="style" className="text-[11px] sm:text-xs py-1.5">
                    Style &amp; Photo
                  </TabsTrigger>
                  <TabsTrigger value="basics" className="text-[11px] sm:text-xs py-1.5">
                    Basics
                  </TabsTrigger>
                  <TabsTrigger value="edu-skills" className="text-[11px] sm:text-xs py-1.5">
                    Edu &amp; Skills
                  </TabsTrigger>
                  <TabsTrigger value="projects" className="text-[11px] sm:text-xs py-1.5">
                    Projects
                  </TabsTrigger>
                  <TabsTrigger value="exp" className="text-[11px] sm:text-xs py-1.5">
                    Experience
                  </TabsTrigger>
                </TabsList>

                {/* Tab 0: Templates, Fonts & Profile Photo */}
                <TabsContent value="style" className="space-y-5 pt-2">
                  {/* Photo Upload */}
                  <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-navy-900">
                          Candidate Photo (Optional)
                        </p>
                        <p className="text-xs text-slate-500">
                          Useful for campus portals &amp; visual CVs. Toggle off
                          anytime for photo-free international ATS drives.
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-4">
                      <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-white">
                        {contactInfo.photoDataUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={contactInfo.photoDataUrl}
                            alt="Uploaded headshot"
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <Camera className="h-6 w-6 text-slate-400" />
                        )}
                      </div>

                      <div className="space-y-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-navy-900 shadow-2xs hover:bg-slate-50">
                            <Camera className="h-3.5 w-3.5 text-electric-500" />
                            {contactInfo.photoDataUrl ? "Change Photo" : "Upload Photo"}
                            <input
                              type="file"
                              accept="image/png,image/jpeg,image/webp"
                              className="hidden"
                              onChange={handlePhotoUpload}
                            />
                          </label>

                          {contactInfo.photoDataUrl && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() =>
                                setContactInfo((prev) => ({
                                  ...prev,
                                  photoDataUrl: "",
                                  showPhoto: false,
                                }))
                              }
                              className="text-xs text-rose-600 hover:text-rose-700"
                            >
                              <X className="h-3.5 w-3.5" />
                              Remove
                            </Button>
                          )}
                        </div>

                        {contactInfo.photoDataUrl && (
                          <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-700 select-none">
                            <input
                              type="checkbox"
                              checked={Boolean(contactInfo.showPhoto)}
                              onChange={(e) =>
                                setContactInfo((prev) => ({
                                  ...prev,
                                  showPhoto: e.target.checked,
                                }))
                              }
                              className="h-3.5 w-3.5 rounded border-slate-300 text-electric-500"
                            />
                            Show photo on resume preview &amp; PDF
                          </label>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Professional Templates */}
                  <div className="space-y-2">
                    <Label className="flex items-center gap-1.5">
                      <Palette className="h-3.5 w-3.5 text-electric-500" />
                      Professional CV Templates
                    </Label>
                    <div className="grid gap-2.5 sm:grid-cols-2">
                      {RESUME_TEMPLATES.map((tpl) => {
                        const selected =
                          (contactInfo.templateId ?? "classic-ats") === tpl.id;
                        return (
                          <button
                            key={tpl.id}
                            type="button"
                            onClick={() =>
                              setContactInfo((prev) => ({
                                ...prev,
                                templateId: tpl.id,
                              }))
                            }
                            className={`rounded-xl border p-3 text-left transition-all cursor-pointer ${
                              selected
                                ? "border-electric-500 bg-electric-50/70 ring-1 ring-electric-500"
                                : "border-slate-200 bg-white hover:border-slate-300"
                            }`}
                          >
                            <p className="text-xs font-bold text-navy-900">
                              {tpl.name}
                            </p>
                            <p className="mt-0.5 text-[11px] text-slate-500">
                              {tpl.subtitle}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Typography & Accent Color */}
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="res-font">Typography / Font</Label>
                      <Select
                        value={contactInfo.fontFamily ?? "jakarta"}
                        onValueChange={(v) =>
                          setContactInfo((prev) => ({
                            ...prev,
                            fontFamily: v as ResumeFontOption,
                          }))
                        }
                      >
                        <SelectTrigger id="res-font">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {RESUME_FONTS.map((f) => (
                            <SelectItem key={f.id} value={f.id}>
                              {f.label} ({f.preview})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-1.5">
                      <Label>Accent Color</Label>
                      <div className="flex flex-wrap gap-2 pt-1">
                        {RESUME_ACCENTS.map((acc) => {
                          const selected =
                            (contactInfo.accentColor ?? "navy") === acc.id;
                          return (
                            <button
                              key={acc.id}
                              type="button"
                              onClick={() =>
                                setContactInfo((prev) => ({
                                  ...prev,
                                  accentColor: acc.id,
                                }))
                              }
                              className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-all cursor-pointer ${
                                selected
                                  ? "border-electric-500 bg-electric-50 text-navy-900"
                                  : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                              }`}
                            >
                              <span
                                className={`h-3 w-3 rounded-full ${acc.swatchClass}`}
                              />
                              {acc.label.split(" ")[1] ?? acc.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </TabsContent>

                {/* Tab 1: Basics & Summary */}
                <TabsContent value="basics" className="space-y-4 pt-2">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="res-title">Resume Version Name</Label>
                      <Input
                        id="res-title"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="res-branch">Engineering Branch</Label>
                      <Select value={branchId} onValueChange={setBranchId}>
                        <SelectTrigger id="res-branch">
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
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="res-role">Target Role</Label>
                      <Input
                        id="res-role"
                        value={targetRole}
                        onChange={(e) => setTargetRole(e.target.value)}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="res-name">Full Name</Label>
                      <Input
                        id="res-name"
                        value={contactInfo.fullName}
                        onChange={(e) =>
                          setContactInfo({ ...contactInfo, fullName: e.target.value })
                        }
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="res-email">Email</Label>
                      <Input
                        id="res-email"
                        value={contactInfo.email}
                        onChange={(e) =>
                          setContactInfo({ ...contactInfo, email: e.target.value })
                        }
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="res-phone">Phone</Label>
                      <Input
                        id="res-phone"
                        placeholder="+91 98XXXXXXXX"
                        value={contactInfo.phone}
                        onChange={(e) =>
                          setContactInfo({ ...contactInfo, phone: e.target.value })
                        }
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="res-linkedin">LinkedIn URL / Handle</Label>
                      <Input
                        id="res-linkedin"
                        placeholder="linkedin.com/in/username"
                        value={contactInfo.linkedin}
                        onChange={(e) =>
                          setContactInfo({ ...contactInfo, linkedin: e.target.value })
                        }
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="res-github">GitHub / Portfolio</Label>
                      <Input
                        id="res-github"
                        placeholder="github.com/username"
                        value={contactInfo.githubOrPortfolio}
                        onChange={(e) =>
                          setContactInfo({
                            ...contactInfo,
                            githubOrPortfolio: e.target.value,
                          })
                        }
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <Label htmlFor="res-summary">Professional Summary</Label>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={suggestingKey !== null || !user.isAuthenticated || !geminiConfigured}
                        onClick={() => void requestAiSuggestion("summary", "summary")}
                        className="h-7 px-2 text-xs text-electric-500 hover:bg-electric-50 hover:text-blue-700"
                      >
                        {suggestingKey === "summary" ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Wand2 className="h-3.5 w-3.5" />
                        )}
                        AI Suggest Summary
                      </Button>
                    </div>
                    <textarea
                      id="res-summary"
                      rows={3}
                      placeholder="Concise 2-3 line summary highlighting your engineering branch, core technical skills, and key project focus..."
                      value={summary}
                      onChange={(e) => setSummary(e.target.value)}
                      className="w-full rounded-lg border border-slate-200 bg-white p-3 text-sm text-navy-900 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric-500/25 focus-visible:border-electric-500"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="res-jd">
                      Target Job Description (Optional — improves ATS keyword match)
                    </Label>
                    <textarea
                      id="res-jd"
                      rows={2}
                      placeholder="Paste a job description here before clicking AI ATS Audit..."
                      value={jobDescription}
                      onChange={(e) => setJobDescription(e.target.value)}
                      className="w-full rounded-lg border border-slate-200 bg-slate-50/70 p-3 text-xs text-navy-900 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric-500/25 focus-visible:border-electric-500"
                    />
                  </div>
                </TabsContent>

                {/* Tab 2: Education & Skills */}
                <TabsContent value="edu-skills" className="space-y-5 pt-2">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <Label>Education</Label>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          setEducation((prev) => [
                            ...prev,
                            {
                              institution: "",
                              degree: "",
                              branch: "",
                              graduationYear: "",
                              cgpa: "",
                            },
                          ])
                        }
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Add
                      </Button>
                    </div>
                    {education.map((edu, idx) => (
                      <div
                        key={idx}
                        className="rounded-xl border border-slate-200 bg-slate-50/60 p-3 space-y-2.5"
                      >
                        <div className="grid gap-2.5 sm:grid-cols-2">
                          <Input
                            placeholder="University / College"
                            value={edu.institution}
                            onChange={(e) => {
                              const next = [...education];
                              next[idx] = { ...edu, institution: e.target.value };
                              setEducation(next);
                            }}
                          />
                          <Input
                            placeholder="Degree (e.g. B.Tech)"
                            value={edu.degree}
                            onChange={(e) => {
                              const next = [...education];
                              next[idx] = { ...edu, degree: e.target.value };
                              setEducation(next);
                            }}
                          />
                          <Input
                            placeholder="Branch / Major"
                            value={edu.branch}
                            onChange={(e) => {
                              const next = [...education];
                              next[idx] = { ...edu, branch: e.target.value };
                              setEducation(next);
                            }}
                          />
                          <div className="grid grid-cols-2 gap-2">
                            <Input
                              placeholder="Year (2027)"
                              value={edu.graduationYear}
                              onChange={(e) => {
                                const next = [...education];
                                next[idx] = {
                                  ...edu,
                                  graduationYear: e.target.value,
                                };
                                setEducation(next);
                              }}
                            />
                            <Input
                              placeholder="CGPA (8.7)"
                              value={edu.cgpa}
                              onChange={(e) => {
                                const next = [...education];
                                next[idx] = { ...edu, cgpa: e.target.value };
                                setEducation(next);
                              }}
                            />
                          </div>
                        </div>
                        {education.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              setEducation(education.filter((_, i) => i !== idx))
                            }
                            className="text-xs text-red-600 hover:underline cursor-pointer"
                          >
                            Remove education
                          </button>
                        )}
                      </div>
                    ))}
                  </div>

                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Label>Skill Groups</Label>
                      <div className="flex items-center gap-1.5">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          disabled={suggestingKey !== null || !user.isAuthenticated || !geminiConfigured}
                          onClick={() => void requestAiSuggestion("skills", "skills")}
                          className="h-8 px-2.5 text-xs text-electric-500 hover:bg-electric-50 hover:text-blue-700"
                        >
                          {suggestingKey === "skills" ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Wand2 className="h-3.5 w-3.5" />
                          )}
                          AI Suggest Role Skills
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            setSkills((prev) => [
                              ...prev,
                              { category: "", items: "" },
                            ])
                          }
                        >
                          <Plus className="h-3.5 w-3.5" />
                          Add Group
                        </Button>
                      </div>
                    </div>
                    {skills.map((group, idx) => (
                      <div
                        key={idx}
                        className="grid gap-2 sm:grid-cols-12 items-center"
                      >
                        <Input
                          className="sm:col-span-4"
                          placeholder="Category"
                          value={group.category}
                          onChange={(e) => {
                            const next = [...skills];
                            next[idx] = { ...group, category: e.target.value };
                            setSkills(next);
                          }}
                        />
                        <Input
                          className="sm:col-span-7"
                          placeholder="Comma-separated skills"
                          value={group.items}
                          onChange={(e) => {
                            const next = [...skills];
                            next[idx] = { ...group, items: e.target.value };
                            setSkills(next);
                          }}
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="sm:col-span-1"
                          onClick={() =>
                            setSkills(skills.filter((_, i) => i !== idx))
                          }
                        >
                          <Trash2 className="h-4 w-4 text-slate-400" />
                        </Button>
                      </div>
                    ))}
                  </div>
                </TabsContent>

                {/* Tab 3: Projects */}
                <TabsContent value="projects" className="space-y-4 pt-2">
                  <div className="flex items-center justify-between">
                    <Label>Engineering Projects</Label>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        setProjects((prev) => [
                          ...prev,
                          { title: "", techOrTools: "", duration: "", bullets: [""] },
                        ])
                      }
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add Project
                    </Button>
                  </div>

                  {projects.map((proj, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 space-y-2.5"
                    >
                      <div className="grid gap-2.5 sm:grid-cols-3">
                        <Input
                          placeholder="Project Title"
                          value={proj.title}
                          onChange={(e) => {
                            const next = [...projects];
                            next[idx] = { ...proj, title: e.target.value };
                            setProjects(next);
                          }}
                        />
                        <Input
                          placeholder="Tools / Tech Stack"
                          value={proj.techOrTools}
                          onChange={(e) => {
                            const next = [...projects];
                            next[idx] = { ...proj, techOrTools: e.target.value };
                            setProjects(next);
                          }}
                        />
                        <Input
                          placeholder="Timeline (e.g. Jan–Apr 2026)"
                          value={proj.duration}
                          onChange={(e) => {
                            const next = [...projects];
                            next[idx] = { ...proj, duration: e.target.value };
                            setProjects(next);
                          }}
                        />
                      </div>

                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <Label className="text-xs text-slate-500">
                            Impact Bullets (one per line)
                          </Label>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            disabled={suggestingKey !== null || !user.isAuthenticated || !geminiConfigured}
                            onClick={() =>
                              void requestAiSuggestion(
                                "project_bullets",
                                `project_${idx}`,
                                idx
                              )
                            }
                            className="h-7 px-2 text-xs text-electric-500 hover:bg-electric-50 hover:text-blue-700"
                          >
                            {suggestingKey === `project_${idx}` ? (
                              <Loader2 className="h-3 w-3 animate-spin" />
                            ) : (
                              <Wand2 className="h-3 w-3" />
                            )}
                            AI Suggest / Polish Bullets
                          </Button>
                        </div>
                        <textarea
                          rows={3}
                          placeholder="Designed and validated X using Y, improving Z by [N%]..."
                          value={proj.bullets.join("\n")}
                          onChange={(e) => {
                            const next = [...projects];
                            next[idx] = {
                              ...proj,
                              bullets: e.target.value.split(/\r?\n/),
                            };
                            setProjects(next);
                          }}
                          className="w-full rounded-lg border border-slate-200 bg-white p-2.5 text-xs leading-relaxed text-navy-900 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric-500/25"
                        />
                      </div>

                      {projects.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setProjects(projects.filter((_, i) => i !== idx))
                          }
                          className="text-xs text-red-600 hover:underline cursor-pointer"
                        >
                          Remove project
                        </button>
                      )}
                    </div>
                  ))}
                </TabsContent>

                {/* Tab 4: Experience & Achievements */}
                <TabsContent value="exp" className="space-y-4 pt-2">
                  <div className="flex items-center justify-between">
                    <Label>Internships &amp; Lab Experience</Label>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        setExperience((prev) => [
                          ...prev,
                          {
                            organization: "",
                            role: "",
                            duration: "",
                            bullets: [""],
                          },
                        ])
                      }
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add Experience
                    </Button>
                  </div>

                  {experience.length === 0 ? (
                    <p className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-4 text-xs text-slate-500">
                      No internships added yet—click <strong>Add Experience</strong>{" "}
                      if you have internship, research lab, or club engineering
                      experience.
                    </p>
                  ) : (
                    experience.map((exp, idx) => (
                      <div
                        key={idx}
                        className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 space-y-2.5"
                      >
                        <div className="grid gap-2.5 sm:grid-cols-3">
                          <Input
                            placeholder="Organization / Lab"
                            value={exp.organization}
                            onChange={(e) => {
                              const next = [...experience];
                              next[idx] = { ...exp, organization: e.target.value };
                              setExperience(next);
                            }}
                          />
                          <Input
                            placeholder="Role"
                            value={exp.role}
                            onChange={(e) => {
                              const next = [...experience];
                              next[idx] = { ...exp, role: e.target.value };
                              setExperience(next);
                            }}
                          />
                          <Input
                            placeholder="Duration"
                            value={exp.duration}
                            onChange={(e) => {
                              const next = [...experience];
                              next[idx] = { ...exp, duration: e.target.value };
                              setExperience(next);
                            }}
                          />
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <Label className="text-xs text-slate-500">
                            Role Impact Bullets
                          </Label>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            disabled={suggestingKey !== null || !user.isAuthenticated || !geminiConfigured}
                            onClick={() =>
                              void requestAiSuggestion(
                                "experience_bullets",
                                `exp_${idx}`,
                                idx
                              )
                            }
                            className="h-7 px-2 text-xs text-electric-500 hover:bg-electric-50 hover:text-blue-700"
                          >
                            {suggestingKey === `exp_${idx}` ? (
                              <Loader2 className="h-3 w-3 animate-spin" />
                            ) : (
                              <Wand2 className="h-3 w-3" />
                            )}
                            AI Polish Bullets
                          </Button>
                        </div>
                        <textarea
                          rows={3}
                          placeholder="Key contributions and measurable outcomes (one bullet per line)..."
                          value={exp.bullets.join("\n")}
                          onChange={(e) => {
                            const next = [...experience];
                            next[idx] = {
                              ...exp,
                              bullets: e.target.value.split(/\r?\n/),
                            };
                            setExperience(next);
                          }}
                          className="w-full rounded-lg border border-slate-200 bg-white p-2.5 text-xs leading-relaxed text-navy-900 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric-500/25"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setExperience(experience.filter((_, i) => i !== idx))
                          }
                          className="text-xs text-red-600 hover:underline cursor-pointer"
                        >
                          Remove experience
                        </button>
                      </div>
                    ))
                  )}

                  <div className="space-y-1.5 pt-2">
                    <Label htmlFor="res-achievements">
                      Certifications &amp; Achievements (one per line)
                    </Label>
                    <textarea
                      id="res-achievements"
                      rows={3}
                      placeholder="e.g. Smart India Hackathon Finalist&#10;AWS Certified Cloud Practitioner"
                      value={achievementsText}
                      onChange={(e) => setAchievementsText(e.target.value)}
                      className="w-full rounded-lg border border-slate-200 bg-white p-3 text-xs leading-relaxed text-navy-900 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric-500/25"
                    />
                  </div>
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
        </div>

        {/* Right: Live ATS Preview & AI Scorecard */}
        <div className="xl:col-span-6 space-y-4">
          <Tabs
            value={rightTab}
            onValueChange={(v) => setRightTab(v as "preview" | "audit")}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <TabsList>
                <TabsTrigger value="preview">
                  <FileText className="h-3.5 w-3.5 mr-1.5" />
                  Live ATS Preview
                </TabsTrigger>
                <TabsTrigger value="audit">
                  <Sparkles className="h-3.5 w-3.5 mr-1.5" />
                  AI ATS Scorecard
                  {atsScore !== null && (
                    <Badge variant="electric" className="ml-2 font-mono text-[10px]">
                      {atsScore}
                    </Badge>
                  )}
                </TabsTrigger>
              </TabsList>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setRightTab("preview");
                  setTimeout(() => window.print(), 100);
                }}
              >
                <Printer className="h-3.5 w-3.5" />
                Export PDF
              </Button>
            </div>

            <TabsContent value="preview" className="space-y-3">
              {/* Quick Template & Font Switcher Bar */}
              <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/80 px-3 py-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mr-1">
                  Quick Style:
                </span>
                <Select
                  value={contactInfo.templateId ?? "classic-ats"}
                  onValueChange={(v) =>
                    setContactInfo((prev) => ({
                      ...prev,
                      templateId: v as ResumeTemplateId,
                    }))
                  }
                >
                  <SelectTrigger className="h-8 w-44 bg-white text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {RESUME_TEMPLATES.map((t) => (
                      <SelectItem key={t.id} value={t.id}>
                        {t.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Select
                  value={contactInfo.fontFamily ?? "jakarta"}
                  onValueChange={(v) =>
                    setContactInfo((prev) => ({
                      ...prev,
                      fontFamily: v as ResumeFontOption,
                    }))
                  }
                >
                  <SelectTrigger className="h-8 w-44 bg-white text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {RESUME_FONTS.map((f) => (
                      <SelectItem key={f.id} value={f.id}>
                        {f.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <div className="flex items-center gap-1 ml-auto">
                  {RESUME_ACCENTS.map((acc) => {
                    const selected =
                      (contactInfo.accentColor ?? "navy") === acc.id;
                    return (
                      <button
                        key={acc.id}
                        type="button"
                        title={acc.label}
                        onClick={() =>
                          setContactInfo((prev) => ({
                            ...prev,
                            accentColor: acc.id,
                          }))
                        }
                        className={`h-5 w-5 rounded-full ${acc.swatchClass} transition-transform cursor-pointer ${
                          selected
                            ? "ring-2 ring-electric-500 ring-offset-2 scale-105"
                            : "opacity-75 hover:opacity-100"
                        }`}
                      />
                    );
                  })}
                </div>
              </div>

              <ResumePreviewSheet
                contactInfo={contactInfo}
                summary={summary}
                education={education}
                skills={skills}
                projects={projects}
                experience={experience}
                achievementsList={achievementsList}
              />
            </TabsContent>

            <TabsContent value="audit">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">AI ATS Audit Report</CardTitle>
                  <CardDescription>
                    Role-calibrated keyword coverage and bullet impact review for{" "}
                    <strong>{targetRole}</strong>.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {atsFeedback && atsScore !== null ? (
                    <div className="space-y-5">
                      <div className="rounded-xl border border-blue-200 bg-electric-50/70 p-4 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold uppercase tracking-wider text-blue-800">
                            ATS Match Score
                          </span>
                          <span className="font-mono text-2xl font-bold text-navy-900">
                            {atsScore} / 100
                          </span>
                        </div>
                        <Progress value={atsScore} />
                        <p className="text-xs leading-relaxed text-slate-700 pt-1">
                          {atsFeedback.summary}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-navy-900 mb-2">
                          Missing Role Keywords (click to insert into Skills)
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {atsFeedback.missingKeywords.map((kw) => (
                            <button
                              key={kw}
                              type="button"
                              onClick={() => handleInsertKeyword(kw)}
                              className="cursor-pointer transition-transform hover:scale-[1.03]"
                            >
                              <Badge variant="warning">+ {kw}</Badge>
                            </button>
                          ))}
                        </div>
                      </div>

                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-navy-900 mb-2">
                          Section Improvements
                        </p>
                        <ul className="space-y-1.5">
                          {atsFeedback.sectionFeedback.map((item) => (
                            <li
                              key={item}
                              className="flex items-start gap-2 text-xs text-slate-700"
                            >
                              <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-electric-500 shrink-0" />
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="rounded-xl border border-navy-800/15 bg-navy-900 p-4 text-white space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-xs font-semibold uppercase tracking-wider text-electric-400">
                            Suggested Summary
                          </p>
                          <Button
                            type="button"
                            variant="secondary"
                            size="sm"
                            onClick={() => {
                              setSummary(atsFeedback.improvedSummary);
                              setStatusMessage(
                                "Applied AI summary—click Save Draft to persist."
                              );
                            }}
                          >
                            Apply to Summary
                          </Button>
                        </div>
                        <p className="text-xs leading-relaxed text-slate-200">
                          {atsFeedback.improvedSummary}
                        </p>
                      </div>

                      {atsFeedback.bulletRewrites.length > 0 && (
                        <div className="space-y-2.5">
                          <p className="text-xs font-semibold uppercase tracking-wider text-navy-900">
                            Impact Bullet Rewrites
                          </p>
                          {atsFeedback.bulletRewrites.map((rw, idx) => (
                            <div
                              key={idx}
                              className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-1.5 text-xs"
                            >
                              <p className="text-slate-500 line-through">
                                {rw.original}
                              </p>
                              <p className="font-medium text-navy-900">
                                → {rw.improved}
                              </p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-6 py-12 text-center">
                      <Sparkles className="h-8 w-8 text-slate-400 mb-3" />
                      <p className="text-sm font-semibold text-navy-900">
                        No ATS audit run on this draft yet
                      </p>
                      <p className="mt-1 max-w-sm text-xs leading-relaxed text-slate-500">
                        Fill in your summary, skills, or projects on the left
                        and click <strong>AI ATS Audit</strong> to score your
                        resume and generate tailored bullet rewrites.
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
}
