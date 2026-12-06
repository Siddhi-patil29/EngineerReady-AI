import { GoogleGenAI, Type } from "@google/genai";
import {
  GEMINI_COACH_MODEL,
  isGeminiConfigured,
  normalizeList,
} from "@/lib/gemini/client";

export type PlacementHiringTier =
  | "service_it"
  | "product_tech"
  | "core_psu"
  | "startup_intern";

export type ApplicationDriveType =
  | "campus_drive"
  | "off_campus"
  | "internship"
  | "referral";

export type ApplicationStage =
  | "saved"
  | "applied"
  | "oa_test"
  | "interviewing"
  | "offer"
  | "rejected";

export interface SelectionRoundItem {
  roundName: string;
  format: string;
  focusTopics: string[];
  tips: string;
}

export interface LikelyQuestionItem {
  category: string;
  question: string;
  strategy: string;
}

export interface PlaybookChecklistItem {
  id: string;
  task: string;
  completed: boolean;
}

export interface ApplicationChecklistItem {
  id: string;
  label: string;
  done: boolean;
}

export interface GeneratePlaybookInput {
  branchName: string;
  branchCode: string;
  coreSubjects: string[];
  toolsAndStandards: string[];
  companyOrTrack: string;
  targetRole: string;
  hiringTier: PlacementHiringTier;
  jobDescription?: string;
  resumeContext?: string;
}

export interface GeneratedPlaybookOutput {
  overview: string;
  selectionRounds: SelectionRoundItem[];
  mustPrepareTopics: string[];
  likelyQuestions: LikelyQuestionItem[];
  prepChecklist: PlaybookChecklistItem[];
  modelUsed: string;
}

const TIER_DESCRIPTIONS: Record<PlacementHiringTier, string> = {
  service_it:
    "Mass campus / digital hiring pattern: quantitative aptitude, coding basics, SQL/OOPs, and HR communication.",
  product_tech:
    "Product engineering pattern: timed DSA rounds, CS fundamentals (OS/DBMS/Networks), project architecture defense, and behavioral ownership.",
  core_psu:
    "Core engineering & industrial drive pattern: discipline fundamentals, design codes/standards, simulation/CAD/PLC/hardware depth, and practical troubleshooting.",
  startup_intern:
    "Fast-paced startup / internship hiring: practical take-home or live building, API/hardware prototyping, portfolio ownership, and shipping velocity.",
};

export function computePlaybookProgress(checklist: PlaybookChecklistItem[]): number {
  if (!Array.isArray(checklist) || checklist.length === 0) return 0;
  const done = checklist.filter((i) => Boolean(i.completed)).length;
  return Math.round((done / checklist.length) * 100);
}

/**
 * Generates a company/hiring-track placement preparation playbook via Gemini.
 */
export async function generatePlacementPlaybookWithGemini(
  input: GeneratePlaybookInput
): Promise<GeneratedPlaybookOutput> {
  if (!isGeminiConfigured()) {
    throw new Error("GEMINI_NOT_CONFIGURED");
  }

  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY!.trim() });

  const prompt = `You are a senior campus placement director and technical hiring advisor preparing an engineering student for a real hiring drive.
Company / Hiring Pattern: ${input.companyOrTrack}
Target Role: ${input.targetRole}
Engineering Branch: ${input.branchName} (${input.branchCode})
Core Branch Subjects: ${input.coreSubjects.join(", ")}
Tools & Standards: ${input.toolsAndStandards.join(", ")}
Hiring Tier Pattern: ${TIER_DESCRIPTIONS[input.hiringTier]}
${
  input.jobDescription?.trim()
    ? `Target Job Description:\n"""\n${input.jobDescription.trim().slice(0, 2000)}\n"""\n`
    : ""
}
${
  input.resumeContext?.trim()
    ? `Candidate Resume Context (highlight how to align their existing projects & bridge gaps):\n${input.resumeContext.trim()}\n`
    : ""
}
Note: Be realistic about standard industry hiring patterns without claiming unverified proprietary secret questions.
Generate:
1. "overview": 2-3 sentences summarizing how ${input.companyOrTrack} typically evaluates candidates for ${input.targetRole} (${input.branchCode}) and how this student should position themselves.
2. "selectionRounds": 3-4 typical hiring stages ("roundName", "format", "focusTopics" array of 2-4 strings, "tips" 1-2 sentences).
3. "mustPrepareTopics": 6-8 high-probability technical/aptitude/core topics.
4. "likelyQuestions": 4 representative OA/Technical/HR questions ("category", "question", "strategy" describing how to answer concisely).
5. "prepChecklist": 5-6 concrete pre-interview sprint action items ("task").`;

  const res = await ai.models.generateContent({
    model: GEMINI_COACH_MODEL,
    contents: prompt,
    config: {
      temperature: 0.35,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          overview: { type: Type.STRING },
          selectionRounds: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                roundName: { type: Type.STRING },
                format: { type: Type.STRING },
                focusTopics: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                tips: { type: Type.STRING },
              },
              required: ["roundName", "format", "focusTopics", "tips"],
            },
          },
          mustPrepareTopics: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          likelyQuestions: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                category: { type: Type.STRING },
                question: { type: Type.STRING },
                strategy: { type: Type.STRING },
              },
              required: ["category", "question", "strategy"],
            },
          },
          prepChecklist: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                task: { type: Type.STRING },
              },
              required: ["task"],
            },
          },
        },
        required: [
          "overview",
          "selectionRounds",
          "mustPrepareTopics",
          "likelyQuestions",
          "prepChecklist",
        ],
      },
    },
  });

  if (!res.text) {
    throw new Error("Empty response returned by Gemini.");
  }

  const parsed = JSON.parse(res.text) as Record<string, unknown>;

  const rawRounds = Array.isArray(parsed.selectionRounds)
    ? parsed.selectionRounds
    : [];
  const selectionRounds: SelectionRoundItem[] = rawRounds
    .slice(0, 5)
    .map((r, idx) => {
      const item = (r ?? {}) as Record<string, unknown>;
      return {
        roundName:
          String(item.roundName ?? "").trim() || `Round ${idx + 1}`,
        format: String(item.format ?? "").trim() || "Technical Evaluation",
        focusTopics: normalizeList(
          item.focusTopics,
          input.coreSubjects[0] || "Core Fundamentals"
        ),
        tips:
          String(item.tips ?? "").trim() ||
          "Explain constraints and verify assumptions clearly before answering.",
      };
    });

  const rawQuestions = Array.isArray(parsed.likelyQuestions)
    ? parsed.likelyQuestions
    : [];
  const likelyQuestions: LikelyQuestionItem[] = rawQuestions
    .slice(0, 6)
    .map((q) => {
      const item = (q ?? {}) as Record<string, unknown>;
      return {
        category: String(item.category ?? "Technical").trim(),
        question:
          String(item.question ?? "").trim() ||
          `Walk through your key ${input.branchCode} project architecture and engineering tradeoffs.`,
        strategy:
          String(item.strategy ?? "").trim() ||
          "Use Problem → Constraints → Solution Tradeoffs → Quantified Outcome.",
      };
    });

  const rawChecklist = Array.isArray(parsed.prepChecklist)
    ? parsed.prepChecklist
    : [];
  const prepChecklist: PlaybookChecklistItem[] = rawChecklist
    .slice(0, 8)
    .map((c, idx) => {
      const item = (c ?? {}) as Record<string, unknown>;
      return {
        id: `chk-${idx + 1}`,
        task:
          String(item.task ?? "").trim() ||
          `Complete targeted revision for ${input.targetRole}`,
        completed: false,
      };
    });

  return {
    overview:
      typeof parsed.overview === "string" && parsed.overview.trim()
        ? parsed.overview.trim()
        : `Structured hiring preparation playbook for ${input.companyOrTrack} (${input.targetRole}).`,
    selectionRounds,
    mustPrepareTopics: normalizeList(
      parsed.mustPrepareTopics,
      input.coreSubjects[0] || "Core Fundamentals"
    ).slice(0, 10),
    likelyQuestions,
    prepChecklist,
    modelUsed: GEMINI_COACH_MODEL,
  };
}
