import { GoogleGenAI, Type } from "@google/genai";
import {
  GEMINI_COACH_MODEL,
  isGeminiConfigured,
  normalizeList,
} from "@/lib/gemini/client";

export type MentorTopicMode =
  | "general"
  | "electives_projects"
  | "internship_offer"
  | "higher_studies_vs_job"
  | "career_pivot";

export interface DecisionOptionItem {
  option: string;
  pros: string[];
  cons: string[];
  bestWhen: string;
}

export interface MentorActionLink {
  label: string;
  href: string;
}

export interface MentorMessage {
  id: string;
  role: "user" | "mentor";
  content: string;
  createdAt: string;
  decisionMatrix?: DecisionOptionItem[];
  actionLinks?: MentorActionLink[];
  suggestedFollowUps?: string[];
  keyTakeaway?: string;
}

export interface AskCareerMentorInput {
  branchName: string;
  branchCode: string;
  coreSubjects: string[];
  toolsAndStandards: string[];
  targetRole: string;
  topicMode: MentorTopicMode;
  userMessage: string;
  conversationHistory: MentorMessage[];
  studentContextSummary?: string;
}

export interface AskCareerMentorOutput {
  reply: string;
  suggestedTitle: string;
  decisionMatrix: DecisionOptionItem[];
  actionLinks: MentorActionLink[];
  suggestedFollowUps: string[];
  keyTakeaway: string;
  modelUsed: string;
}

const TOPIC_MODE_GUIDE: Record<MentorTopicMode, string> = {
  general:
    "Provide practical, structured career mentoring calibrated to the student's engineering discipline, skills, and placement goals.",
  electives_projects:
    "Advise on high-ROI college electives, minor tracks, lab/capstone project architecture, and quantifiable portfolio proof.",
  internship_offer:
    "Evaluate internship vs. full-time offers, compensation/learning tradeoffs, PPO conversion odds, and negotiation tactics.",
  higher_studies_vs_job:
    "Give objective tradeoff frameworks comparing immediate industry placement, GATE/PSU tracks, and MS/M.Tech specialization.",
  career_pivot:
    "Map realistic skill bridges, transferrable engineering strengths, and portfolio steps to pivot domains or branches smoothly.",
};

const VALID_MODULES: Record<string, { label: string; href: string }> = {
  "communication-coach": {
    label: "Practice in Communication Coach",
    href: "/dashboard/communication-coach",
  },
  "mock-interview": {
    label: "Simulate in Mock Interview",
    href: "/dashboard/mock-interview",
  },
  "resume-builder": {
    label: "Update Resume & ATS Check",
    href: "/dashboard/resume-builder",
  },
  "mock-tests": {
    label: "Take Targeted Mock Test",
    href: "/dashboard/mock-tests",
  },
  "career-roadmap": {
    label: "Build in Career Roadmap",
    href: "/dashboard/career-roadmap",
  },
  "placement-prep": {
    label: "Plan Drive in Placement Prep",
    href: "/dashboard/placement-prep",
  },
  analytics: {
    label: "Inspect Performance Analytics",
    href: "/dashboard/analytics",
  },
};

function sanitizeModuleSlugs(raw: unknown): MentorActionLink[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const links: MentorActionLink[] = [];
  for (const item of raw) {
    if (typeof item !== "string") continue;
    const key = item.trim().toLowerCase();
    const mapped = VALID_MODULES[key];
    if (mapped && !seen.has(key)) {
      seen.add(key);
      links.push(mapped);
    }
    if (links.length >= 3) break;
  }
  return links;
}

/**
 * Generates structured, context-aware engineering career guidance via Gemini.
 */
export async function askCareerMentorWithGemini(
  input: AskCareerMentorInput
): Promise<AskCareerMentorOutput> {
  if (!isGeminiConfigured()) {
    throw new Error("GEMINI_NOT_CONFIGURED");
  }

  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY!.trim() });

  const historyText = input.conversationHistory
    .slice(-8)
    .map(
      (msg) =>
        `${msg.role === "user" ? "Student" : "Mentor"}: ${msg.content.trim()}`
    )
    .join("\n\n");

  const systemInstruction = `You are the EngineerReady AI Career Mentor — a trusted principal engineer and university placement advisor for engineering students across all branches.
Mentoring Focus: ${TOPIC_MODE_GUIDE[input.topicMode]}
Guidelines:
- Anchor advice in the student's actual Engineering Branch (${input.branchName}), core subjects, target role (${input.targetRole}), and live platform context if provided.
- Never fabricate test scores, job offers, or resume items that do not exist in their context.
- Be concrete and opinionated enough to help them act today: include concrete project specs, elective trade-offs, timeline checkpoints, or decision criteria.
- Whenever the student compares 2+ options (offers, tracks, electives, higher studies vs job, stacks), populate "decisionMatrix" with 2 to 4 clear options; otherwise return [].
- Return "recommendedModules" strictly chosen from these slugs: ["communication-coach","mock-interview","resume-builder","mock-tests","career-roadmap","placement-prep","analytics"].`;

  const prompt = `Student Discipline Context:
- Branch: ${input.branchName} (${input.branchCode})
- Core Branch Subjects: ${input.coreSubjects.join(", ")}
- Industry Tools & Standards: ${input.toolsAndStandards.join(", ")}
- Target Role: ${input.targetRole}
${
  input.studentContextSummary?.trim()
    ? `\nLive Student Platform Context (Resume, Readiness Telemetry & Pipeline):\n${input.studentContextSummary.trim()}\n`
    : "\nLive Student Platform Context: Not attached or baseline not recorded yet.\n"
}
${historyText ? `\nRecent Thread Conversation:\n${historyText}\n` : ""}
Latest Student Question:
"""
${input.userMessage.trim()}
"""

Respond cleanly in strict JSON matching the schema:
- suggestedTitle: 4-7 word title summarizing this mentoring topic.
- reply: clear, structured advice (use crisp paragraphs and short bullet lines using "- " when listing steps).
- keyTakeaway: 1 punchy sentence capturing the core decision rule or priority from this reply.
- decisionMatrix: optional array (2-4 options) comparing choices when relevant, else [].
- recommendedModules: 1-3 relevant EngineerReady module slugs for immediate execution.
- suggestedFollowUps: 3 concise natural follow-up questions the student could ask next.`;

  const res = await ai.models.generateContent({
    model: GEMINI_COACH_MODEL,
    contents: prompt,
    config: {
      systemInstruction,
      temperature: 0.4,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          suggestedTitle: { type: Type.STRING },
          reply: { type: Type.STRING },
          keyTakeaway: { type: Type.STRING },
          decisionMatrix: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                option: { type: Type.STRING },
                pros: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                cons: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                bestWhen: { type: Type.STRING },
              },
              required: ["option", "pros", "cons", "bestWhen"],
            },
          },
          recommendedModules: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          suggestedFollowUps: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
        },
        required: [
          "suggestedTitle",
          "reply",
          "keyTakeaway",
          "decisionMatrix",
          "recommendedModules",
          "suggestedFollowUps",
        ],
      },
    },
  });

  const text = res.text?.trim();
  if (!text) {
    throw new Error("Empty response returned by Gemini.");
  }

  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(text) as Record<string, unknown>;
  } catch {
    throw new Error("Gemini returned malformed JSON.");
  }

  const decisionMatrix: DecisionOptionItem[] = Array.isArray(
    parsed.decisionMatrix
  )
    ? parsed.decisionMatrix
        .slice(0, 4)
        .map((raw) => {
          const item = (raw ?? {}) as Record<string, unknown>;
          return {
            option:
              typeof item.option === "string" && item.option.trim()
                ? item.option.trim()
                : "Option",
            pros: normalizeList(item.pros, "Strong alignment with core skills").slice(
              0,
              3
            ),
            cons: normalizeList(item.cons, "Requires focused preparation time").slice(
              0,
              3
            ),
            bestWhen:
              typeof item.bestWhen === "string" && item.bestWhen.trim()
                ? item.bestWhen.trim()
                : "Matches your target role timeline",
          };
        })
        .filter((d) => d.option.length > 0)
    : [];

  const actionLinks = sanitizeModuleSlugs(parsed.recommendedModules);
  const suggestedFollowUps = normalizeList(
    parsed.suggestedFollowUps,
    "What project should I prioritize this semester for my target role?"
  ).slice(0, 3);

  return {
    suggestedTitle:
      typeof parsed.suggestedTitle === "string" && parsed.suggestedTitle.trim()
        ? parsed.suggestedTitle.trim().slice(0, 140)
        : `${input.branchCode} Career Mentorship`,
    reply:
      typeof parsed.reply === "string" && parsed.reply.trim()
        ? parsed.reply.trim()
        : "Focus on one quantified capstone project and validate core fundamentals via timed practice.",
    keyTakeaway:
      typeof parsed.keyTakeaway === "string" && parsed.keyTakeaway.trim()
        ? parsed.keyTakeaway.trim().slice(0, 260)
        : "Align semester electives, project proof, and interview prep to one primary role track.",
    decisionMatrix,
    actionLinks:
      actionLinks.length > 0
        ? actionLinks
        : [VALID_MODULES["career-roadmap"], VALID_MODULES["analytics"]],
    suggestedFollowUps,
    modelUsed: GEMINI_COACH_MODEL,
  };
}
