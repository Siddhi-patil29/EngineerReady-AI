import { GoogleGenAI, Type } from "@google/genai";
import {
  clampScore,
  GEMINI_COACH_MODEL,
  isGeminiConfigured,
  normalizeList,
} from "@/lib/gemini/client";

export interface ResumeContactInfo {
  fullName: string;
  email: string;
  phone: string;
  location: string;
  linkedin: string;
  githubOrPortfolio: string;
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
