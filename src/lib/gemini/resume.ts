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
  | "executive-serif";

export type ResumeFontOption = "jakarta" | "inter" | "serif" | "mono-tech";

export type ResumeAccentColor = "navy" | "electric" | "teal" | "slate";

export interface ResumeContactInfo {
  fullName: string;
  email: string;
  phone: string;
  location: string;
  linkedin: string;
  githubOrPortfolio: string;
  photoDataUrl?: string;
  showPhoto?: boolean;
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

export interface ResumeAtsFeedback {
  summary: string;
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
6. Provide up to 4 high-impact bulletRewrites taking weak/existing bullets from Projects or Experience (if none exist, propose 2 starter bullet templates marked clearly for their branch).`;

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

  return {
    atsScore: clampScore(parsed.atsScore),
    feedback: {
      summary:
        typeof parsed.summary === "string" && parsed.summary.trim()
          ? parsed.summary.trim()
          : "ATS resume audit completed.",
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
