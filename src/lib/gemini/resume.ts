import { GoogleGenAI, Type } from "@google/genai";
import {
  clampScore,
  GEMINI_COACH_MODEL,
  isGeminiConfigured,
  normalizeList,
} from "@/lib/gemini/client";

export type ResumeTemplateId =
  | "classic-ats"
  | "modern-sidebar"
  | "minimal-tech"
  | "executive-serif"
  | "two-tone-banner"
  | "compact-grid"
  | "right-sidebar"
  | "timeline-pro";

export type ResumeFontOption =
  | "jakarta"
  | "inter"
  | "dm-sans"
  | "work-sans"
  | "space-grotesk"
  | "serif"
  | "source-serif"
  | "mono-tech";

export type ResumeAccentColor =
  | "navy"
  | "electric"
  | "teal"
  | "slate"
  | "indigo"
  | "burgundy";

export type ResumePhotoShape = "rounded" | "square" | "circle";

export interface ResumeContactInfo {
  fullName: string;
  email: string;
  phone: string;
  location: string;
  linkedin: string;
  githubOrPortfolio: string;
  portfolioUrl?: string;
  photoDataUrl?: string;
  showPhoto?: boolean;
  photoShape?: ResumePhotoShape;
  photoZoom?: number;
  photoOffsetX?: number;
  photoOffsetY?: number;
  templateId?: ResumeTemplateId;
  fontFamily?: ResumeFontOption;
  accentColor?: ResumeAccentColor;
}

export interface ResumeEducationItem {
  institution: string;
  degree: string;
  branch: string;
  graduationYear: string;
  cgpa: string;
}

export interface ResumeSkillGroup {
  category: string;
  items: string;
}

export interface ResumeProjectItem {
  title: string;
  techOrTools: string;
  duration: string;
  link?: string;
  bullets: string[];
}

export interface ResumeExperienceItem {
  organization: string;
  role: string;
  duration: string;
  bullets: string[];
}

export interface ResumeBulletRewrite {
  original: string;
  improved: string;
}

export interface ResumeAtsSubScores {
  keywordMatch: number;
  impactQuantification: number;
  atsFormatting: number;
  roleAlignment: number;
}

export interface ResumeFeaturedUpgrade {
  title: string;
  rationale: string;
  suggestedText: string;
}

export interface ResumeAtsFeedback {
  summary: string;
  verdict?: "Interview Ready" | "Strong Foundation" | "Needs Tuning";
  subScores?: ResumeAtsSubScores;
  featuredUpgrade?: ResumeFeaturedUpgrade;
  missingKeywords: string[];
  sectionFeedback: string[];
  improvedSummary: string;
  bulletRewrites: ResumeBulletRewrite[];
}

export interface ResumeAuditInput {
  branchName: string;
  branchCode: string;
  targetRole: string;
  summary: string;
  education: ResumeEducationItem[];
  skills: ResumeSkillGroup[];
  projects: ResumeProjectItem[];
  experience: ResumeExperienceItem[];
  achievements: string[];
  jobDescription?: string;
}

export async function analyzeResumeWithGemini(input: ResumeAuditInput): Promise<{
  atsScore: number;
  feedback: ResumeAtsFeedback;
  modelUsed: string;
}> {
  if (!isGeminiConfigured()) {
    throw new Error("GEMINI_NOT_CONFIGURED");
  }

  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY!.trim() });

  const formattedProjects = input.projects
    .map(
      (p) =>
        `- ${p.title} (${p.techOrTools}${p.duration ? `, ${p.duration}` : ""}):\n  ${p.bullets
          .map((b) => `* ${b}`)
          .join("\n  ")}`
    )
    .join("\n");

  const formattedExperience = input.experience
    .map(
      (e) =>
        `- ${e.role} at ${e.organization} (${e.duration}):\n  ${e.bullets
          .map((b) => `* ${b}`)
          .join("\n  ")}`
    )
    .join("\n");

  const formattedSkills = input.skills
    .map((s) => `${s.category}: ${s.items}`)
    .join("\n");

  const formattedEdu = input.education
    .map(
      (e) =>
        `${e.degree} (${e.branch}) - ${e.institution}, Class of ${e.graduationYear}${
          e.cgpa ? `, CGPA/Score: ${e.cgpa}` : ""
        }`
    )
    .join("\n");

  const prompt = `You are a senior engineering recruiter and ATS specialist auditing an engineering student's resume.
Branch: ${input.branchName} (${input.branchCode})
Target Role: ${input.targetRole}
${
  input.jobDescription?.trim()
    ? `Target Job Description:\n"""\n${input.jobDescription.trim().slice(0, 2500)}\n"""`
    : "No specific job description pasted; evaluate against standard industry ATS criteria for this engineering role."
}

Candidate Resume Content:
Summary: ${input.summary || "(empty)"}
Education:
${formattedEdu || "(none provided)"}
Skills:
${formattedSkills || "(none provided)"}
Projects:
${formattedProjects || "(none provided)"}
Experience / Internships:
${formattedExperience || "(none provided)"}
Achievements / Certifications:
${input.achievements.length > 0 ? input.achievements.join("; ") : "(none provided)"}

Rules:
1. Score strictly from 0 to 100 (atsScore) based on ATS keyword alignment, action-verb impact, quantified engineering outcomes, and clarity.
2. NEVER fabricate projects, tools, companies, or numbers the candidate didn't include. If numbers are missing, use placeholders like [X%] or [N ms] in improvedSummary / bulletRewrites and note why quantification helps.
3. Provide 3-6 specific missingKeywords relevant to ${input.targetRole} (${input.branchCode}).
4. Provide 3-5 concrete sectionFeedback items.
5. Provide an improvedSummary (2-3 crisp lines tailored to ${input.targetRole}).
6. Provide up to 4 high-impact bulletRewrites taking exact existing bullets from Projects or Experience (if none exist, propose 2 starter bullet templates marked clearly for their branch). Keep "original" verbatim to what the candidate wrote so it can be auto-replaced.
7. Score subScores (0-100 each): keywordMatch, impactQuantification, atsFormatting, roleAlignment.
8. Provide one featuredUpgrade: the single highest-leverage improvement ("title", "rationale", and concrete "suggestedText" ready to copy or apply) that will make this resume stand out most for ${input.targetRole}.`;

  const res = await ai.models.generateContent({
    model: GEMINI_COACH_MODEL,
    contents: prompt,
    config: {
      temperature: 0.25,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          atsScore: {
            type: Type.INTEGER,
            description: "Overall ATS readiness score from 0 to 100.",
          },
          verdict: {
            type: Type.STRING,
            description:
              "One of: Interview Ready, Strong Foundation, Needs Tuning",
          },
          subScores: {
            type: Type.OBJECT,
            properties: {
              keywordMatch: { type: Type.INTEGER },
              impactQuantification: { type: Type.INTEGER },
              atsFormatting: { type: Type.INTEGER },
              roleAlignment: { type: Type.INTEGER },
            },
            required: [
              "keywordMatch",
              "impactQuantification",
              "atsFormatting",
              "roleAlignment",
            ],
          },
          featuredUpgrade: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              rationale: { type: Type.STRING },
              suggestedText: { type: Type.STRING },
            },
            required: ["title", "rationale", "suggestedText"],
          },
          summary: {
            type: Type.STRING,
            description: "2-3 sentence overall ATS diagnostic summary.",
          },
          missingKeywords: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          sectionFeedback: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          improvedSummary: {
            type: Type.STRING,
          },
          bulletRewrites: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                original: { type: Type.STRING },
                improved: { type: Type.STRING },
              },
              required: ["original", "improved"],
            },
          },
        },
        required: [
          "atsScore",
          "verdict",
          "subScores",
          "featuredUpgrade",
          "summary",
          "missingKeywords",
          "sectionFeedback",
          "improvedSummary",
          "bulletRewrites",
        ],
      },
    },
  });

  if (!res.text) {
    throw new Error("Empty response from Gemini.");
  }

  const parsed = JSON.parse(res.text) as Record<string, unknown>;
  const rawRewrites = Array.isArray(parsed.bulletRewrites)
    ? parsed.bulletRewrites
    : [];

  const bulletRewrites: ResumeBulletRewrite[] = rawRewrites
    .filter(
      (item): item is { original: string; improved: string } =>
        Boolean(item) &&
        typeof (item as { original?: unknown }).original === "string" &&
        typeof (item as { improved?: unknown }).improved === "string"
    )
    .slice(0, 4)
    .map((item) => ({
      original: item.original.trim(),
      improved: item.improved.trim(),
    }));

  const overallScore = clampScore(parsed.atsScore);
  const rawSub = (parsed.subScores ?? {}) as Record<string, unknown>;
  const subScores: ResumeAtsSubScores = {
    keywordMatch: clampScore(rawSub.keywordMatch ?? overallScore),
    impactQuantification: clampScore(
      rawSub.impactQuantification ?? overallScore
    ),
    atsFormatting: clampScore(rawSub.atsFormatting ?? 80),
    roleAlignment: clampScore(rawSub.roleAlignment ?? overallScore),
  };

  const rawVerdict =
    typeof parsed.verdict === "string" ? parsed.verdict.trim() : "";
  const verdict: ResumeAtsFeedback["verdict"] =
    rawVerdict === "Interview Ready" ||
    rawVerdict === "Strong Foundation" ||
    rawVerdict === "Needs Tuning"
      ? rawVerdict
      : overallScore >= 80
        ? "Interview Ready"
        : overallScore >= 60
          ? "Strong Foundation"
          : "Needs Tuning";

  const rawFeat = (parsed.featuredUpgrade ?? {}) as Record<string, unknown>;
  const featuredUpgrade: ResumeFeaturedUpgrade = {
    title:
      typeof rawFeat.title === "string" && rawFeat.title.trim()
        ? rawFeat.title.trim()
        : `Tailor Top Project for ${input.targetRole}`,
    rationale:
      typeof rawFeat.rationale === "string" && rawFeat.rationale.trim()
        ? rawFeat.rationale.trim()
        : "Highlighting quantified impact and domain tools at the top boosts recruiter screen rates.",
    suggestedText:
      typeof rawFeat.suggestedText === "string" && rawFeat.suggestedText.trim()
        ? rawFeat.suggestedText.trim()
        : (typeof parsed.improvedSummary === "string"
            ? parsed.improvedSummary.trim()
            : input.summary),
  };

  return {
    atsScore: overallScore,
    feedback: {
      summary:
        typeof parsed.summary === "string" && parsed.summary.trim()
          ? parsed.summary.trim()
          : "ATS resume audit completed.",
      verdict,
      subScores,
      featuredUpgrade,
      missingKeywords: normalizeList(
        parsed.missingKeywords,
        "Add role-specific tools and measurable engineering metrics."
      ),
      sectionFeedback: normalizeList(
        parsed.sectionFeedback,
        "Lead project bullets with strong action verbs and outcomes."
      ),
      improvedSummary:
        typeof parsed.improvedSummary === "string" &&
        parsed.improvedSummary.trim()
          ? parsed.improvedSummary.trim()
          : input.summary,
      bulletRewrites,
    },
    modelUsed: GEMINI_COACH_MODEL,
  };
}

export type ResumeSuggestField =
  | "summary"
  | "skills"
  | "project_bullets"
  | "experience_bullets";

export interface ResumeSuggestInput {
  field: ResumeSuggestField;
  branchName: string;
  branchCode: string;
  targetRole: string;
  currentSummary?: string;
  skills?: ResumeSkillGroup[];
  projects?: ResumeProjectItem[];
  projectFocus?: ResumeProjectItem;
  experienceFocus?: ResumeExperienceItem;
  jobDescription?: string;
}

export interface ResumeSuggestionResult {
  field: ResumeSuggestField;
  summary?: string;
  skillCategory?: string;
  suggestedSkills?: string;
  bullets?: string[];
  modelUsed: string;
}

/**
 * Generates targeted inline AI suggestions for specific resume sections.
 */
export async function suggestResumeContentWithGemini(
  input: ResumeSuggestInput
): Promise<ResumeSuggestionResult> {
  if (!isGeminiConfigured()) {
    throw new Error("GEMINI_NOT_CONFIGURED");
  }

  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY!.trim() });
  const jdNote = input.jobDescription?.trim()
    ? `Target Job Description excerpt:\n${input.jobDescription.trim().slice(0, 1500)}`
    : "";

  if (input.field === "summary") {
    const skillsText = (input.skills ?? [])
      .map((s) => `${s.category}: ${s.items}`)
      .filter(Boolean)
      .join(" | ");
    const projectNames = (input.projects ?? [])
      .map((p) => p.title)
      .filter(Boolean)
      .join(", ");

    const res = await ai.models.generateContent({
      model: GEMINI_COACH_MODEL,
      contents: `Write or refine a crisp 2-3 sentence professional resume summary for an engineering student.
Branch: ${input.branchName} (${input.branchCode})
Target Role: ${input.targetRole}
Current Draft Summary: ${input.currentSummary?.trim() || "(none yet)"}
Skills: ${skillsText || "(none listed)"}
Projects: ${projectNames || "(none listed)"}
${jdNote}
Rules: Keep it strictly truthful to the skills/projects listed, avoid buzzword fluff ("hardworking, passionate"), and focus on engineering capability and role alignment.`,
      config: {
        temperature: 0.35,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: { type: Type.STRING },
          },
          required: ["summary"],
        },
      },
    });

    const parsed = JSON.parse(res.text || "{}") as { summary?: string };
    return {
      field: "summary",
      summary: parsed.summary?.trim() || input.currentSummary || "",
      modelUsed: GEMINI_COACH_MODEL,
    };
  }

  if (input.field === "skills") {
    const existingSkills = (input.skills ?? [])
      .map((s) => `${s.category}: ${s.items}`)
      .join("\n");

    const res = await ai.models.generateContent({
      model: GEMINI_COACH_MODEL,
      contents: `Suggest high-signal ATS skills and tools that are currently missing or helpful for this engineering student's resume.
Branch: ${input.branchName} (${input.branchCode})
Target Role: ${input.targetRole}
Already Listed Skills:
${existingSkills || "(none yet)"}
${jdNote}
Return one concise category title (e.g., "Role-Specific Tools & Frameworks") and 6-10 comma-separated technical skills NOT already listed above.`,
      config: {
        temperature: 0.3,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            skillCategory: { type: Type.STRING },
            suggestedSkills: { type: Type.STRING },
          },
          required: ["skillCategory", "suggestedSkills"],
        },
      },
    });

    const parsed = JSON.parse(res.text || "{}") as {
      skillCategory?: string;
      suggestedSkills?: string;
    };
    return {
      field: "skills",
      skillCategory:
        parsed.skillCategory?.trim() || "Recommended Role Competencies",
      suggestedSkills: parsed.suggestedSkills?.trim() || "",
      modelUsed: GEMINI_COACH_MODEL,
    };
  }

  if (input.field === "project_bullets") {
    const p = input.projectFocus ?? {
      title: "Engineering Project",
      techOrTools: "",
      duration: "",
      bullets: [],
    };
    const res = await ai.models.generateContent({
      model: GEMINI_COACH_MODEL,
      contents: `Craft or upgrade 3 high-impact ATS resume bullet points for an engineering student's project.
Branch: ${input.branchName} (${input.branchCode})
Target Role: ${input.targetRole}
Project Title: ${p.title || "(untitled project)"}
Tools / Tech Stack: ${p.techOrTools || "(not specified)"}
Existing Draft Bullets:
${p.bullets.filter((b) => b.trim()).join("\n") || "(empty — generate strong starter bullets grounded in the title/tools)"}
${jdNote}
Rules:
- Start each bullet with a strong engineering action verb (Architected, Engineered, Implemented, Simulated, Validated, Optimized).
- Use Google XYZ / STAR impact framing; if exact metrics aren't given, use clean placeholders like [X%] or [N ms] so the student can fill real values rather than inventing fake numbers.`,
      config: {
        temperature: 0.35,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            bullets: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
          },
          required: ["bullets"],
        },
      },
    });

    const parsed = JSON.parse(res.text || "{}") as { bullets?: unknown };
    return {
      field: "project_bullets",
      bullets: normalizeList(
        parsed.bullets,
        "Engineered core system architecture and validated functionality under test scenarios."
      ).slice(0, 4),
      modelUsed: GEMINI_COACH_MODEL,
    };
  }

  // experience_bullets
  const ex = input.experienceFocus ?? {
    organization: "Engineering Organization",
    role: "Engineering Intern",
    duration: "",
    bullets: [],
  };
  const res = await ai.models.generateContent({
    model: GEMINI_COACH_MODEL,
    contents: `Craft or upgrade 3 high-impact ATS resume bullet points for an engineering internship/lab experience.
Branch: ${input.branchName} (${input.branchCode})
Target Role: ${input.targetRole}
Role: ${ex.role || "Engineering Intern"}
Organization: ${ex.organization || "(organization)"}
Existing Draft Bullets:
${ex.bullets.filter((b) => b.trim()).join("\n") || "(empty — create starter role bullets with placeholders like [X%])"}
${jdNote}
Rules: Lead with concrete action verbs and engineering outcomes without fabricating fake company facts.`,
    config: {
      temperature: 0.35,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          bullets: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
        },
        required: ["bullets"],
      },
    },
  });

  const parsed = JSON.parse(res.text || "{}") as { bullets?: unknown };
  return {
    field: "experience_bullets",
    bullets: normalizeList(
      parsed.bullets,
      "Collaborated with senior engineers to deliver tested technical modules on schedule."
    ).slice(0, 4),
    modelUsed: GEMINI_COACH_MODEL,
  };
}

export interface OldResumeImportInput {
  branchName: string;
  branchCode: string;
  targetRole: string;
  jobDescription?: string;
  rawText?: string;
  fileBase64?: string;
  mimeType?: "application/pdf";
}

export interface ImportedResumeData {
  suggestedTitle: string;
  targetRole: string;
  contactInfo: ResumeContactInfo;
  summary: string;
  education: ResumeEducationItem[];
  skills: ResumeSkillGroup[];
  projects: ResumeProjectItem[];
  experience: ResumeExperienceItem[];
  achievements: string[];
}

export interface OldResumeImportResult {
  extracted: ImportedResumeData;
  atsScore: number;
  feedback: ResumeAtsFeedback;
  modelUsed: string;
}

/**
 * Extracts structured resume fields from an uploaded PDF or raw resume text
 * AND evaluates its ATS readiness score in one Gemini call.
 */
export async function importAndAuditOldResumeWithGemini(
  input: OldResumeImportInput
): Promise<OldResumeImportResult> {
  if (!isGeminiConfigured()) {
    throw new Error("GEMINI_NOT_CONFIGURED");
  }

  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY!.trim() });

  const instruction = `You are a senior engineering recruiter, resume parser, and ATS verification engine.
Given the candidate's existing resume (provided either as PDF document or plain text), perform TWO tasks accurately:
1. EXTRACT every real detail from the old resume into structured JSON fields under "extracted":
   - suggestedTitle: concise resume version name (e.g., "Imported Software Resume").
   - targetRole: best matching target role (${input.targetRole || "infer from resume"}).
   - contactInfo: fullName, email, phone, location, linkedin, githubOrPortfolio (GitHub URL/handle if present), portfolioUrl (personal website/portfolio URL if separate from GitHub).
   - summary, education[], skills[] (grouped cleanly by category + comma-separated items), projects[] (with optional repo/demo link if present), experience[], achievements[].
   - NEVER invent contact details, degrees, projects, or companies not present in the source resume. Leave missing strings empty "".
2. AUDIT the old resume against ATS standards for ${input.branchName} (${input.branchCode}) targeting ${input.targetRole}:
${
  input.jobDescription?.trim()
    ? `Target Job Description:\n"""\n${input.jobDescription.trim().slice(0, 2000)}\n"""`
    : "Evaluate against industry ATS criteria for engineering roles."
}
   - Populate "atsScore" (0-100), "verdict" ("Interview Ready" | "Strong Foundation" | "Needs Tuning"), "subScores" (keywordMatch, impactQuantification, atsFormatting, roleAlignment), "featuredUpgrade" (highest-impact upgrade title/rationale/suggestedText), "auditSummary", "missingKeywords", "sectionFeedback", "improvedSummary", and up to 4 exact "bulletRewrites" (matching verbatim lines from the old resume where possible).`;

  const contentsPayload =
    input.fileBase64 && input.mimeType === "application/pdf"
      ? [
          {
            inlineData: {
              data: input.fileBase64,
              mimeType: "application/pdf",
            },
          },
          { text: instruction },
        ]
      : `${instruction}\n\nOLD RESUME CONTENT:\n"""\n${(input.rawText || "").slice(0, 18000)}\n"""`;

  const res = await ai.models.generateContent({
    model: GEMINI_COACH_MODEL,
    contents: contentsPayload,
    config: {
      temperature: 0.2,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          extracted: {
            type: Type.OBJECT,
            properties: {
              suggestedTitle: { type: Type.STRING },
              targetRole: { type: Type.STRING },
              contactInfo: {
                type: Type.OBJECT,
                properties: {
                  fullName: { type: Type.STRING },
                  email: { type: Type.STRING },
                  phone: { type: Type.STRING },
                  location: { type: Type.STRING },
                  linkedin: { type: Type.STRING },
                  githubOrPortfolio: { type: Type.STRING },
                  portfolioUrl: { type: Type.STRING },
                },
                required: [
                  "fullName",
                  "email",
                  "phone",
                  "location",
                  "linkedin",
                  "githubOrPortfolio",
                  "portfolioUrl",
                ],
              },
              summary: { type: Type.STRING },
              education: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    institution: { type: Type.STRING },
                    degree: { type: Type.STRING },
                    branch: { type: Type.STRING },
                    graduationYear: { type: Type.STRING },
                    cgpa: { type: Type.STRING },
                  },
                  required: [
                    "institution",
                    "degree",
                    "branch",
                    "graduationYear",
                    "cgpa",
                  ],
                },
              },
              skills: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    category: { type: Type.STRING },
                    items: { type: Type.STRING },
                  },
                  required: ["category", "items"],
                },
              },
              projects: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    techOrTools: { type: Type.STRING },
                    duration: { type: Type.STRING },
                    link: { type: Type.STRING },
                    bullets: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                    },
                  },
                  required: ["title", "techOrTools", "duration", "bullets"],
                },
              },
              experience: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    organization: { type: Type.STRING },
                    role: { type: Type.STRING },
                    duration: { type: Type.STRING },
                    bullets: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                    },
                  },
                  required: ["organization", "role", "duration", "bullets"],
                },
              },
              achievements: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
            },
            required: [
              "suggestedTitle",
              "targetRole",
              "contactInfo",
              "summary",
              "education",
              "skills",
              "projects",
              "experience",
              "achievements",
            ],
          },
          atsScore: { type: Type.INTEGER },
          verdict: { type: Type.STRING },
          subScores: {
            type: Type.OBJECT,
            properties: {
              keywordMatch: { type: Type.INTEGER },
              impactQuantification: { type: Type.INTEGER },
              atsFormatting: { type: Type.INTEGER },
              roleAlignment: { type: Type.INTEGER },
            },
            required: [
              "keywordMatch",
              "impactQuantification",
              "atsFormatting",
              "roleAlignment",
            ],
          },
          featuredUpgrade: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              rationale: { type: Type.STRING },
              suggestedText: { type: Type.STRING },
            },
            required: ["title", "rationale", "suggestedText"],
          },
          auditSummary: { type: Type.STRING },
          missingKeywords: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          sectionFeedback: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          improvedSummary: { type: Type.STRING },
          bulletRewrites: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                original: { type: Type.STRING },
                improved: { type: Type.STRING },
              },
              required: ["original", "improved"],
            },
          },
        },
        required: [
          "extracted",
          "atsScore",
          "verdict",
          "subScores",
          "featuredUpgrade",
          "auditSummary",
          "missingKeywords",
          "sectionFeedback",
          "improvedSummary",
          "bulletRewrites",
        ],
      },
    },
  });

  if (!res.text) {
    throw new Error("Empty response from Gemini.");
  }

  const parsed = JSON.parse(res.text) as Record<string, unknown>;
  const rawExt = (parsed.extracted ?? {}) as Record<string, unknown>;
  const rawContact = (rawExt.contactInfo ?? {}) as Record<string, unknown>;
  const overallScore = clampScore(parsed.atsScore);
  const rawSub = (parsed.subScores ?? {}) as Record<string, unknown>;
  const rawFeat = (parsed.featuredUpgrade ?? {}) as Record<string, unknown>;
  const rawRewrites = Array.isArray(parsed.bulletRewrites)
    ? parsed.bulletRewrites
    : [];

  const bulletRewrites: ResumeBulletRewrite[] = rawRewrites
    .filter(
      (item): item is { original: string; improved: string } =>
        Boolean(item) &&
        typeof (item as { original?: unknown }).original === "string" &&
        typeof (item as { improved?: unknown }).improved === "string"
    )
    .slice(0, 4)
    .map((item) => ({
      original: item.original.trim(),
      improved: item.improved.trim(),
    }));

  const rawVerdict =
    typeof parsed.verdict === "string" ? parsed.verdict.trim() : "";
  const verdict: ResumeAtsFeedback["verdict"] =
    rawVerdict === "Interview Ready" ||
    rawVerdict === "Strong Foundation" ||
    rawVerdict === "Needs Tuning"
      ? rawVerdict
      : overallScore >= 80
        ? "Interview Ready"
        : overallScore >= 60
          ? "Strong Foundation"
          : "Needs Tuning";

  const extracted: ImportedResumeData = {
    suggestedTitle:
      typeof rawExt.suggestedTitle === "string" && rawExt.suggestedTitle.trim()
        ? rawExt.suggestedTitle.trim().slice(0, 120)
        : "Imported Placement Resume",
    targetRole:
      typeof rawExt.targetRole === "string" && rawExt.targetRole.trim()
        ? rawExt.targetRole.trim().slice(0, 120)
        : input.targetRole,
    contactInfo: {
      fullName: String(rawContact.fullName ?? "").trim(),
      email: String(rawContact.email ?? "").trim(),
      phone: String(rawContact.phone ?? "").trim(),
      location: String(rawContact.location ?? "").trim(),
      linkedin: String(rawContact.linkedin ?? "").trim(),
      githubOrPortfolio: String(rawContact.githubOrPortfolio ?? "").trim(),
      portfolioUrl: String(rawContact.portfolioUrl ?? "").trim(),
    },
    summary: String(rawExt.summary ?? "").trim(),
    education: Array.isArray(rawExt.education)
      ? rawExt.education.slice(0, 4).map((e) => {
          const item = (e ?? {}) as Record<string, unknown>;
          return {
            institution: String(item.institution ?? "").trim(),
            degree: String(item.degree ?? "").trim(),
            branch: String(item.branch ?? "").trim(),
            graduationYear: String(item.graduationYear ?? "").trim(),
            cgpa: String(item.cgpa ?? "").trim(),
          };
        })
      : [],
    skills: Array.isArray(rawExt.skills)
      ? rawExt.skills.slice(0, 8).map((s) => {
          const item = (s ?? {}) as Record<string, unknown>;
          return {
            category: String(item.category ?? "Technical Skills").trim(),
            items: String(item.items ?? "").trim(),
          };
        })
      : [],
    projects: Array.isArray(rawExt.projects)
      ? rawExt.projects.slice(0, 6).map((p) => {
          const item = (p ?? {}) as Record<string, unknown>;
          return {
            title: String(item.title ?? "").trim(),
            techOrTools: String(item.techOrTools ?? "").trim(),
            duration: String(item.duration ?? "").trim(),
            link: String(item.link ?? "").trim(),
            bullets: Array.isArray(item.bullets)
              ? item.bullets
                  .map((b) => String(b ?? "").trim())
                  .filter(Boolean)
                  .slice(0, 6)
              : [],
          };
        })
      : [],
    experience: Array.isArray(rawExt.experience)
      ? rawExt.experience.slice(0, 6).map((ex) => {
          const item = (ex ?? {}) as Record<string, unknown>;
          return {
            organization: String(item.organization ?? "").trim(),
            role: String(item.role ?? "").trim(),
            duration: String(item.duration ?? "").trim(),
            bullets: Array.isArray(item.bullets)
              ? item.bullets
                  .map((b) => String(b ?? "").trim())
                  .filter(Boolean)
                  .slice(0, 6)
              : [],
          };
        })
      : [],
    achievements: Array.isArray(rawExt.achievements)
      ? rawExt.achievements
          .map((a) => String(a ?? "").trim())
          .filter(Boolean)
          .slice(0, 10)
      : [],
  };

  return {
    extracted,
    atsScore: overallScore,
    feedback: {
      summary:
        typeof parsed.auditSummary === "string" && parsed.auditSummary.trim()
          ? parsed.auditSummary.trim()
          : "Old resume parsed and audited for ATS readiness.",
      verdict,
      subScores: {
        keywordMatch: clampScore(rawSub.keywordMatch ?? overallScore),
        impactQuantification: clampScore(
          rawSub.impactQuantification ?? overallScore
        ),
        atsFormatting: clampScore(rawSub.atsFormatting ?? 75),
        roleAlignment: clampScore(rawSub.roleAlignment ?? overallScore),
      },
      featuredUpgrade: {
        title:
          typeof rawFeat.title === "string" && rawFeat.title.trim()
            ? rawFeat.title.trim()
            : `Elevate Impact for ${extracted.targetRole}`,
        rationale:
          typeof rawFeat.rationale === "string" && rawFeat.rationale.trim()
            ? rawFeat.rationale.trim()
            : "Replacing passive duties with quantified engineering metrics increases shortlist probability.",
        suggestedText:
          typeof rawFeat.suggestedText === "string" &&
          rawFeat.suggestedText.trim()
            ? rawFeat.suggestedText.trim()
            : String(parsed.improvedSummary ?? "").trim(),
      },
      missingKeywords: normalizeList(
        parsed.missingKeywords,
        "Add role-specific tools and measurable engineering outcomes."
      ),
      sectionFeedback: normalizeList(
        parsed.sectionFeedback,
        "Quantify engineering outcomes with latency, accuracy, or efficiency metrics."
      ),
      improvedSummary:
        typeof parsed.improvedSummary === "string" &&
        parsed.improvedSummary.trim()
          ? parsed.improvedSummary.trim()
          : extracted.summary,
      bulletRewrites,
    },
    modelUsed: GEMINI_COACH_MODEL,
  };
}

export interface ProfileDraftResult {
  summary: string;
  skills: ResumeSkillGroup[];
  projects: ResumeProjectItem[];
  achievements: string[];
}

/**
 * Generates an editable starter engineering resume draft from the student's
 * saved academic profile, branch fundamentals, and career goal.
 */
export async function generateProfileResumeDraftWithGemini(input: {
  fullName: string;
  branchName: string;
  branchCode: string;
  coreSubjects: string[];
  toolsAndStandards: string[];
  graduationYear: number | null;
  academicYear?: number | null;
  currentSemester?: number | null;
  targetRole: string;
}): Promise<ProfileDraftResult> {
  if (!isGeminiConfigured()) {
    throw new Error("GEMINI_NOT_CONFIGURED");
  }

  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY!.trim() });

  const prompt = `Create an ATS-optimized starter engineering resume draft tailored for this student's profile.
Student Name: ${input.fullName}
Branch: ${input.branchName} (${input.branchCode})
Core Branch Subjects: ${input.coreSubjects.join(", ")}
Tools & Standards: ${input.toolsAndStandards.join(", ")}
Academic Standing: ${
    input.academicYear && input.currentSemester
      ? `Year ${input.academicYear}, Semester ${input.currentSemester}`
      : "Undergraduate Engineering"
  }${input.graduationYear ? `, Class of ${input.graduationYear}` : ""}
Career Goal / Target Role: ${input.targetRole}

Rules:
- NEVER invent fake prior companies, GPAs, or awards.
- Build:
  1. "summary": crisp 2-3 sentence engineering resume summary focused on ${input.targetRole}.
  2. "skills": 3 categorized skill groups ("category", "items" comma-separated) calibrated to ${input.branchCode} & ${input.targetRole}.
  3. "projects": 2 realistic branch-relevant starter/capstone project blueprints ("title", "techOrTools", "duration", "bullets": 2 action-verb bullets each using [X%] placeholders where the student should fill in their real measured result).
  4. "achievements": 2 sample engineering achievement templates using clear [Your Result] placeholders ready to customize.`;

  const res = await ai.models.generateContent({
    model: GEMINI_COACH_MODEL,
    contents: prompt,
    config: {
      temperature: 0.35,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          summary: { type: Type.STRING },
          skills: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                category: { type: Type.STRING },
                items: { type: Type.STRING },
              },
              required: ["category", "items"],
            },
          },
          projects: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                techOrTools: { type: Type.STRING },
                duration: { type: Type.STRING },
                bullets: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
              },
              required: ["title", "techOrTools", "duration", "bullets"],
            },
          },
          achievements: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
        },
        required: ["summary", "skills", "projects", "achievements"],
      },
    },
  });

  const parsed = JSON.parse(res.text || "{}") as Record<string, unknown>;

  const skills: ResumeSkillGroup[] = Array.isArray(parsed.skills)
    ? parsed.skills.slice(0, 5).map((s) => {
        const obj = (s ?? {}) as Record<string, unknown>;
        return {
          category: String(obj.category ?? "Technical Skills").trim(),
          items: String(obj.items ?? input.toolsAndStandards.join(", ")).trim(),
        };
      })
    : [
        {
          category: "Core Engineering",
          items: input.coreSubjects.slice(0, 4).join(", "),
        },
        {
          category: "Tools & Standards",
          items: input.toolsAndStandards.join(", "),
        },
      ];

  const projects: ResumeProjectItem[] = Array.isArray(parsed.projects)
    ? parsed.projects.slice(0, 3).map((p) => {
        const obj = (p ?? {}) as Record<string, unknown>;
        return {
          title: String(obj.title ?? "Branch Engineering Project").trim(),
          techOrTools: String(
            obj.techOrTools ?? input.toolsAndStandards.slice(0, 3).join(", ")
          ).trim(),
          duration: String(obj.duration ?? "Semester Project").trim(),
          link: "",
          bullets: Array.isArray(obj.bullets)
            ? obj.bullets
                .map((b) => String(b ?? "").trim())
                .filter(Boolean)
                .slice(0, 4)
            : ["Designed and validated prototype achieving [X%] benchmark target."],
        };
      })
    : [];

  return {
    summary:
      typeof parsed.summary === "string" && parsed.summary.trim()
        ? parsed.summary.trim()
        : `${input.branchName} student targeting ${input.targetRole} roles with strong foundations in ${input.coreSubjects
            .slice(0, 3)
            .join(", ")}.`,
    skills,
    projects,
    achievements: normalizeList(
      parsed.achievements,
      "Completed [Department / Technical Competition] milestone with [Your Outcome]."
    ),
  };
}
