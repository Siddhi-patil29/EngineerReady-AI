import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { resolveBranch } from "@/data/branches";
import { isGeminiConfigured } from "@/lib/gemini/client";
import {
  analyzeResumeWithGemini,
  generateProfileResumeDraftWithGemini,
  importAndAuditOldResumeWithGemini,
  suggestResumeContentWithGemini,
  type ResumeAccentColor,
  type ResumeContactInfo,
  type ResumeEducationItem,
  type ResumeExperienceItem,
  type ResumeFontOption,
  type ResumePhotoShape,
  type ResumeProjectItem,
  type ResumeSkillGroup,
  type ResumeSuggestField,
  type ResumeTemplateId,
} from "@/lib/gemini/resume";
import { extractTextFromDocxBuffer } from "@/lib/resume/extract-docx";

const VALID_TEMPLATES = new Set<ResumeTemplateId>([
  "classic-ats",
  "modern-sidebar",
  "minimal-tech",
  "executive-serif",
  "two-tone-banner",
  "compact-grid",
  "right-sidebar",
  "timeline-pro",
]);

const VALID_FONTS = new Set<ResumeFontOption>([
  "jakarta",
  "inter",
  "dm-sans",
  "work-sans",
  "space-grotesk",
  "serif",
  "source-serif",
  "mono-tech",
]);

const VALID_ACCENTS = new Set<ResumeAccentColor>([
  "navy",
  "electric",
  "teal",
  "slate",
  "indigo",
  "burgundy",
]);

const VALID_SUGGEST_FIELDS = new Set<ResumeSuggestField>([
  "summary",
  "skills",
  "project_bullets",
  "experience_bullets",
]);

function sanitizePhotoDataUrl(value: unknown): string {
  if (typeof value !== "string") return "";
  const trimmed = value.trim();
  if (trimmed.length > 220_000) return "";
  return /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(
    trimmed
  )
    ? trimmed
    : "";
}

function sanitizeString(value: unknown, maxLen = 500): string {
  return typeof value === "string" ? value.trim().slice(0, maxLen) : "";
}

function sanitizeBullets(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => (typeof item === "string" ? item.trim().slice(0, 400) : ""))
    .filter(Boolean)
    .slice(0, 8);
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
    .from("resumes")
    .select("*")
    .eq("user_id", user.id)
    .order("updated_at", { ascending: false })
    .limit(20);

  if (error) {
    return NextResponse.json(
      { error: "Failed to load resumes." },
      { status: 500 }
    );
  }

  return NextResponse.json({ resumes: data ?? [] });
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
      { error: "Please sign in to save and audit resumes." },
      { status: 401 }
    );
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const action =
    body.action === "analyze"
      ? "analyze"
      : body.action === "suggest"
        ? "suggest"
        : body.action === "import_old"
          ? "import_old"
          : body.action === "generate_from_profile"
            ? "generate_from_profile"
            : "save";
  const resumeId =
    typeof body.id === "string" && body.id.trim() ? body.id.trim() : null;

  const branchId = sanitizeString(body.engineeringBranch, 80) || "cse";
  const branch = resolveBranch(branchId);

  const targetRole =
    sanitizeString(body.targetRole, 120) ||
    branch.targetRoles[0] ||
    "Graduate Engineer";

  if (action === "generate_from_profile") {
    if (!isGeminiConfigured()) {
      return NextResponse.json(
        {
          code: "GEMINI_NOT_CONFIGURED",
          error: "GEMINI_API_KEY is not configured on the server.",
        },
        { status: 503 }
      );
    }

    const { data: profile } = await supabase
      .from("student_profiles")
      .select("full_name, graduation_year, target_role, engineering_branch")
      .eq("id", user.id)
      .maybeSingle();

    const metadata = user.user_metadata ?? {};
    const profileBranch = resolveBranch(
      sanitizeString(body.engineeringBranch, 80) ||
        profile?.engineering_branch ||
        "cse"
    );
    const resolvedRole =
      sanitizeString(body.targetRole, 120) ||
      profile?.target_role ||
      profileBranch.targetRoles[0] ||
      "Graduate Engineer";

    try {
      const draft = await generateProfileResumeDraftWithGemini({
        fullName:
          profile?.full_name ||
          (typeof metadata.full_name === "string" && metadata.full_name.trim()
            ? metadata.full_name.trim()
            : "Engineering Student"),
        branchName: profileBranch.name,
        branchCode: profileBranch.code,
        coreSubjects: profileBranch.coreSubjects,
        toolsAndStandards: profileBranch.toolsAndStandards,
        graduationYear:
          typeof profile?.graduation_year === "number"
            ? profile.graduation_year
            : null,
        academicYear:
          typeof metadata.academic_year === "number"
            ? metadata.academic_year
            : null,
        currentSemester:
          typeof metadata.current_semester === "number"
            ? metadata.current_semester
            : null,
        targetRole: resolvedRole,
      });

      return NextResponse.json({
        draft: {
          ...draft,
          branchId: profileBranch.id,
          targetRole: resolvedRole,
          graduationYear:
            typeof profile?.graduation_year === "number"
              ? String(profile.graduation_year)
              : "",
        },
      });
    } catch {
      return NextResponse.json(
        { error: "Failed to generate profile-based resume draft." },
        { status: 502 }
      );
    }
  }

  if (action === "import_old") {
    if (!isGeminiConfigured()) {
      return NextResponse.json(
        {
          code: "GEMINI_NOT_CONFIGURED",
          error: "GEMINI_API_KEY is not configured on the server.",
        },
        { status: 503 }
      );
    }

    const fileName = sanitizeString(body.fileName, 200).toLowerCase();
    const rawFileBase64 =
      typeof body.fileBase64 === "string" ? body.fileBase64.trim() : "";
    let rawText = sanitizeString(body.rawText, 24000);
    let pdfBase64: string | undefined;

    if (rawFileBase64) {
      if (rawFileBase64.length > 5_200_000) {
        return NextResponse.json(
          { error: "Uploaded resume file is too large (max ~3.5 MB)." },
          { status: 400 }
        );
      }

      if (fileName.endsWith(".pdf") || body.mimeType === "application/pdf") {
        pdfBase64 = rawFileBase64;
      } else if (
        fileName.endsWith(".docx") ||
        body.mimeType ===
          "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
      ) {
        try {
          const buf = Buffer.from(rawFileBase64, "base64");
          rawText = extractTextFromDocxBuffer(buf);
        } catch {
          return NextResponse.json(
            {
              error:
                "Could not read .docx file. Please try exporting it as PDF or pasting the resume text.",
            },
            { status: 400 }
          );
        }
      } else {
        try {
          rawText = Buffer.from(rawFileBase64, "base64").toString("utf8").trim();
        } catch {
          return NextResponse.json(
            { error: "Unsupported text encoding in uploaded file." },
            { status: 400 }
          );
        }
      }
    }

    if (!pdfBase64 && rawText.length < 40) {
      return NextResponse.json(
        {
          error:
            "Please upload a PDF/DOCX/TXT resume file or paste at least 40 characters of your old resume.",
        },
        { status: 400 }
      );
    }

    try {
      const result = await importAndAuditOldResumeWithGemini({
        branchName: branch.name,
        branchCode: branch.code,
        targetRole,
        jobDescription: sanitizeString(body.jobDescription, 2000),
        rawText: pdfBase64 ? undefined : rawText,
        fileBase64: pdfBase64,
        mimeType: pdfBase64 ? "application/pdf" : undefined,
      });

      const createDraft = body.createDraft !== false;
      let createdResume: unknown = null;

      if (createDraft) {
        const ext = result.extracted;
        const contactPayload: ResumeContactInfo = {
          fullName: sanitizeString(ext.contactInfo.fullName, 120),
          email: sanitizeString(ext.contactInfo.email, 160),
          phone: sanitizeString(ext.contactInfo.phone, 40),
          location: sanitizeString(ext.contactInfo.location, 120),
          linkedin: sanitizeString(ext.contactInfo.linkedin, 200),
          githubOrPortfolio: sanitizeString(
            ext.contactInfo.githubOrPortfolio,
            200
          ),
          portfolioUrl: sanitizeString(ext.contactInfo.portfolioUrl, 200),
          photoDataUrl: "",
          showPhoto: false,
          templateId: "classic-ats",
          fontFamily: "jakarta",
          accentColor: "navy",
        };

        const { data: inserted, error: insertErr } = await supabase
          .from("resumes")
          .insert({
            user_id: user.id,
            title: sanitizeString(ext.suggestedTitle, 150) || "Imported Resume",
            engineering_branch: branch.id,
            target_role:
              sanitizeString(ext.targetRole, 120) || targetRole,
            contact_info: contactPayload,
            summary: sanitizeString(ext.summary, 2000),
            education: ext.education,
            skills: ext.skills,
            projects: ext.projects,
            experience: ext.experience,
            achievements: ext.achievements,
            ats_score: result.atsScore,
            ats_feedback: result.feedback,
            model_used: result.modelUsed,
          })
          .select("*")
          .single();

        if (!insertErr && inserted) {
          createdResume = inserted;
        }
      }

      return NextResponse.json({
        imported: result.extracted,
        atsScore: result.atsScore,
        feedback: result.feedback,
        resume: createdResume,
      });
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : "Old resume parsing and ATS audit failed.";
      return NextResponse.json({ error: msg }, { status: 502 });
    }
  }

  const title = sanitizeString(body.title, 150) || `${branch.code} Resume`;
  const summary = sanitizeString(body.summary, 2000);

  const rawContact = (body.contactInfo ?? {}) as Record<string, unknown>;
  const contactInfo: ResumeContactInfo = {
    fullName: sanitizeString(rawContact.fullName, 120),
    email: sanitizeString(rawContact.email, 160),
    phone: sanitizeString(rawContact.phone, 40),
    location: sanitizeString(rawContact.location, 120),
    linkedin: sanitizeString(rawContact.linkedin, 200),
    githubOrPortfolio: sanitizeString(rawContact.githubOrPortfolio, 200),
    portfolioUrl: sanitizeString(rawContact.portfolioUrl, 200),
    photoDataUrl: sanitizePhotoDataUrl(rawContact.photoDataUrl),
    showPhoto: Boolean(rawContact.showPhoto),
    photoShape:
      rawContact.photoShape === "square" || rawContact.photoShape === "circle"
        ? (rawContact.photoShape as ResumePhotoShape)
        : "rounded",
    photoZoom: Math.max(1, Math.min(1.8, Number(rawContact.photoZoom) || 1)),
    photoOffsetX: Math.max(-30, Math.min(30, Number(rawContact.photoOffsetX) || 0)),
    photoOffsetY: Math.max(-30, Math.min(30, Number(rawContact.photoOffsetY) || 0)),
    templateId: VALID_TEMPLATES.has(rawContact.templateId as ResumeTemplateId)
      ? (rawContact.templateId as ResumeTemplateId)
      : "classic-ats",
    fontFamily: VALID_FONTS.has(rawContact.fontFamily as ResumeFontOption)
      ? (rawContact.fontFamily as ResumeFontOption)
      : "jakarta",
    accentColor: VALID_ACCENTS.has(rawContact.accentColor as ResumeAccentColor)
      ? (rawContact.accentColor as ResumeAccentColor)
      : "navy",
  };

  const education: ResumeEducationItem[] = Array.isArray(body.education)
    ? body.education.slice(0, 4).map((e) => {
        const item = (e ?? {}) as Record<string, unknown>;
        return {
          institution: sanitizeString(item.institution, 160),
          degree: sanitizeString(item.degree, 120),
          branch: sanitizeString(item.branch, 120),
          graduationYear: sanitizeString(item.graduationYear, 20),
          cgpa: sanitizeString(item.cgpa, 30),
        };
      })
    : [];

  const skills: ResumeSkillGroup[] = Array.isArray(body.skills)
    ? body.skills.slice(0, 8).map((s) => {
        const item = (s ?? {}) as Record<string, unknown>;
        return {
          category: sanitizeString(item.category, 80),
          items: sanitizeString(item.items, 400),
        };
      })
    : [];

  const projects: ResumeProjectItem[] = Array.isArray(body.projects)
    ? body.projects.slice(0, 6).map((p) => {
        const item = (p ?? {}) as Record<string, unknown>;
        return {
          title: sanitizeString(item.title, 140),
          techOrTools: sanitizeString(item.techOrTools, 200),
          duration: sanitizeString(item.duration, 60),
          link: sanitizeString(item.link, 200),
          bullets: sanitizeBullets(item.bullets),
        };
      })
    : [];

  const experience: ResumeExperienceItem[] = Array.isArray(body.experience)
    ? body.experience.slice(0, 6).map((ex) => {
        const item = (ex ?? {}) as Record<string, unknown>;
        return {
          organization: sanitizeString(item.organization, 140),
          role: sanitizeString(item.role, 120),
          duration: sanitizeString(item.duration, 60),
          bullets: sanitizeBullets(item.bullets),
        };
      })
    : [];

  const achievements = Array.isArray(body.achievements)
    ? body.achievements
        .map((a) => sanitizeString(a, 240))
        .filter(Boolean)
        .slice(0, 10)
    : [];

  if (action === "suggest") {
    if (!isGeminiConfigured()) {
      return NextResponse.json(
        {
          code: "GEMINI_NOT_CONFIGURED",
          error: "GEMINI_API_KEY is not configured on the server.",
        },
        { status: 503 }
      );
    }

    const field = body.field;
    if (
      typeof field !== "string" ||
      !VALID_SUGGEST_FIELDS.has(field as ResumeSuggestField)
    ) {
      return NextResponse.json(
        { error: "Invalid AI suggestion target field." },
        { status: 400 }
      );
    }

    const focusIdx =
      typeof body.itemIndex === "number" && Number.isInteger(body.itemIndex)
        ? Math.max(0, body.itemIndex)
        : 0;

    try {
      const suggestion = await suggestResumeContentWithGemini({
        field: field as ResumeSuggestField,
        branchName: branch.name,
        branchCode: branch.code,
        targetRole,
        currentSummary: summary,
        skills,
        projects,
        projectFocus: projects[focusIdx],
        experienceFocus: experience[focusIdx],
        jobDescription: sanitizeString(body.jobDescription, 1500),
      });
      return NextResponse.json({ suggestion });
    } catch {
      return NextResponse.json(
        { error: "Gemini suggestion failed. Please retry shortly." },
        { status: 502 }
      );
    }
  }

  let atsScore: number | undefined;
  let atsFeedback: unknown;
  let modelUsed: string | undefined;

  if (action === "analyze") {
    if (!isGeminiConfigured()) {
      return NextResponse.json(
        {
          code: "GEMINI_NOT_CONFIGURED",
          error: "GEMINI_API_KEY is not configured on the server.",
        },
        { status: 503 }
      );
    }

    const hasContent =
      Boolean(summary) ||
      projects.some((p) => p.title || p.bullets.length > 0) ||
      experience.some((e) => e.organization || e.bullets.length > 0) ||
      skills.some((s) => s.items);

    if (!hasContent) {
      return NextResponse.json(
        {
          error:
            "Add at least a summary, skills, or one project/experience entry before running an ATS audit.",
        },
        { status: 400 }
      );
    }

    try {
      const audit = await analyzeResumeWithGemini({
        branchName: branch.name,
        branchCode: branch.code,
        targetRole,
        summary,
        education,
        skills,
        projects,
        experience,
        achievements,
        jobDescription: sanitizeString(body.jobDescription, 2500),
      });
      atsScore = audit.atsScore;
      atsFeedback = audit.feedback;
      modelUsed = audit.modelUsed;
    } catch {
      return NextResponse.json(
        { error: "Gemini ATS audit failed. Please retry shortly." },
        { status: 502 }
      );
    }
  }

  const recordPayload: Record<string, unknown> = {
    user_id: user.id,
    title,
    engineering_branch: branch.id,
    target_role: targetRole,
    contact_info: contactInfo,
    summary,
    education,
    skills,
    projects,
    experience,
    achievements,
  };

  if (typeof atsScore === "number") {
    recordPayload.ats_score = atsScore;
    recordPayload.ats_feedback = atsFeedback;
    recordPayload.model_used = modelUsed;
  }

  if (resumeId) {
    const { data: updated, error: updateError } = await supabase
      .from("resumes")
      .update(recordPayload)
      .eq("id", resumeId)
      .eq("user_id", user.id)
      .select("*")
      .maybeSingle();

    if (updateError) {
      return NextResponse.json(
        { error: "Failed to update resume." },
        { status: 500 }
      );
    }
    if (!updated) {
      return NextResponse.json({ error: "Resume not found." }, { status: 404 });
    }
    return NextResponse.json({ resume: updated });
  }

  const { data: created, error: insertError } = await supabase
    .from("resumes")
    .insert(recordPayload)
    .select("*")
    .single();

  if (insertError) {
    return NextResponse.json(
      {
        error:
          "Failed to save resume. Verify that the resumes table migration has been applied.",
      },
      { status: 500 }
    );
  }

  return NextResponse.json({ resume: created }, { status: 201 });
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
    return NextResponse.json({ error: "Missing resume id." }, { status: 400 });
  }

  const { error } = await supabase
    .from("resumes")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) {
    return NextResponse.json(
      { error: "Failed to delete resume." },
      { status: 500 }
    );
  }

  return NextResponse.json({ deleted: true });
}
