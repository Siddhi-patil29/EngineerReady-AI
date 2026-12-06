import { GoogleGenAI, Type } from "@google/genai";
import { GEMINI_COACH_MODEL, isGeminiConfigured } from "@/lib/gemini/client";

export type RoadmapFocusTrack =
  | "campus_placement"
  | "product_swe"
  | "core_engineering"
  | "higher_studies";

export type RoadmapTaskCategory =
  | "skill"
  | "project"
  | "certification"
  | "placement";

export type SkillChecklistStatus = "todo" | "in_progress" | "mastered";

export interface RoadmapTaskItem {
  id: string;
  title: string;
  category: RoadmapTaskCategory;
  weeklyTarget: string;
  completed: boolean;
}

export interface RoadmapPhaseItem {
  id: string;
  phaseTitle: string;
  timeframe: string;
  theme: string;
  tasks: RoadmapTaskItem[];
}

export interface RoadmapSkillItem {
  id: string;
  skill: string;
  priority: "must_have" | "good_to_have";
  status: SkillChecklistStatus;
}

export interface RoadmapProjectBlueprint {
  title: string;
  stack: string;
  outcome: string;
}

export interface GenerateRoadmapInput {
  branchName: string;
  branchCode: string;
  coreSubjects: string[];
  toolsAndStandards: string[];
  targetRole: string;
  currentSemester: number;
  graduationYear: number;
  weeklyHours: number;
  focusTrack: RoadmapFocusTrack;
  resumeContext?: string;
}

export interface GeneratedRoadmapOutput {
  title: string;
  aiSummary: string;
  milestones: RoadmapPhaseItem[];
  skillChecklist: RoadmapSkillItem[];
  projectIdeas: RoadmapProjectBlueprint[];
  modelUsed: string;
}

const FOCUS_TRACK_GUIDE: Record<RoadmapFocusTrack, string> = {
  campus_placement:
    "Prioritize campus placement readiness: aptitude, core subjects, 2-3 quantified resume projects, and interview defense.",
  product_swe:
    "Prioritize product/software engineering depth: DSA mastery, clean system design, full-stack/cloud projects, and GitHub portfolio.",
  core_engineering:
    "Prioritize core engineering & PSU/industry standards: CAD/CAE/VLSI/PLC/Aspen tools, design codes, lab projects, and GATE-level fundamentals.",
  higher_studies:
    "Prioritize GATE / GRE / MS research readiness: deep theoretical mastery, research/capstone papers, technical SOP portfolio, and certifications.",
};

function sanitizeCategory(raw: unknown): RoadmapTaskCategory {
  if (
    raw === "skill" ||
    raw === "project" ||
    raw === "certification" ||
    raw === "placement"
  ) {
    return raw;
  }
  return "skill";
}

export function computeRoadmapCompletion(
  milestones: RoadmapPhaseItem[],
  skills: RoadmapSkillItem[]
): number {
  const allTasks = milestones.flatMap((m) => m.tasks ?? []);
  const taskTotal = allTasks.length;
  const taskDone = allTasks.filter((t) => Boolean(t.completed)).length;

  const skillTotal = skills.length;
  const skillPoints = skills.reduce((sum, s) => {
    if (s.status === "mastered") return sum + 1;
    if (s.status === "in_progress") return sum + 0.5;
    return sum;
  }, 0);

  const denominator = taskTotal + skillTotal;
  if (denominator === 0) return 0;
  return Math.round(((taskDone + skillPoints) / denominator) * 100);
}

/**
 * Generates a semester-by-semester engineering career roadmap via Gemini.
 */
export async function generateCareerRoadmapWithGemini(
  input: GenerateRoadmapInput
): Promise<GeneratedRoadmapOutput> {
  if (!isGeminiConfigured()) {
    throw new Error("GEMINI_NOT_CONFIGURED");
  }

  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY!.trim() });

  const prompt = `You are a senior engineering academic advisor and career strategist creating an actionable semester-by-semester roadmap for an engineering student.
Branch: ${input.branchName} (${input.branchCode})
Core Subjects: ${input.coreSubjects.join(", ")}
Industry Tools & Standards: ${input.toolsAndStandards.join(", ")}
Target Role: ${input.targetRole}
Current Semester: Semester ${input.currentSemester} (of 8)
Graduation Year: Class of ${input.graduationYear}
Weekly Study Capacity: ${input.weeklyHours} hours/week
Focus Track: ${FOCUS_TRACK_GUIDE[input.focusTrack]}
${
  input.resumeContext?.trim()
    ? `\nExisting Student Resume Context (acknowledge what they already have and bridge missing gaps):\n${input.resumeContext.trim()}\n`
    : ""
}
Generate:
1. "title": concise 4-7 word roadmap title (e.g., "CSE 2027 Backend Placement Roadmap").
2. "aiSummary": crisp 2-3 sentence strategic gameplan realistic for ${input.weeklyHours} hrs/week starting in Semester ${input.currentSemester}.
3. "milestones": 3 or 4 sequential milestone phases spanning Semester ${input.currentSemester} through Graduation / Placement Sprint. Each phase needs "phaseTitle", "timeframe", "theme", and 4 specific tasks ("title", "category" in ["skill","project","certification","placement"], "weeklyTarget" e.g. "4 hrs/wk").
4. "skillChecklist": 6 to 8 essential technical skills/tools ("skill", "priority" in ["must_have","good_to_have"]) synced to ${input.targetRole}.
5. "projectIdeas": 3 standout branch-specific portfolio project blueprints ("title", "stack", "outcome").`;

  const res = await ai.models.generateContent({
    model: GEMINI_COACH_MODEL,
    contents: prompt,
    config: {
      temperature: 0.4,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          aiSummary: { type: Type.STRING },
          milestones: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                phaseTitle: { type: Type.STRING },
                timeframe: { type: Type.STRING },
                theme: { type: Type.STRING },
                tasks: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      title: { type: Type.STRING },
                      category: { type: Type.STRING },
                      weeklyTarget: { type: Type.STRING },
                    },
                    required: ["title", "category", "weeklyTarget"],
                  },
                },
              },
              required: ["phaseTitle", "timeframe", "theme", "tasks"],
            },
          },
          skillChecklist: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                skill: { type: Type.STRING },
                priority: { type: Type.STRING },
              },
              required: ["skill", "priority"],
            },
          },
          projectIdeas: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                stack: { type: Type.STRING },
                outcome: { type: Type.STRING },
              },
              required: ["title", "stack", "outcome"],
            },
          },
        },
        required: [
          "title",
          "aiSummary",
          "milestones",
          "skillChecklist",
          "projectIdeas",
        ],
      },
    },
  });

  if (!res.text) {
    throw new Error("Empty response returned by Gemini.");
  }

  const parsed = JSON.parse(res.text) as Record<string, unknown>;
  const rawMilestones = Array.isArray(parsed.milestones)
    ? parsed.milestones
    : [];

  const milestones: RoadmapPhaseItem[] = rawMilestones
    .slice(0, 5)
    .map((m, mIdx) => {
      const item = (m ?? {}) as Record<string, unknown>;
      const rawTasks = Array.isArray(item.tasks) ? item.tasks : [];
      const tasks: RoadmapTaskItem[] = rawTasks
        .slice(0, 8)
        .map((t, tIdx) => {
          const tk = (t ?? {}) as Record<string, unknown>;
          return {
            id: `m${mIdx + 1}-t${tIdx + 1}`,
            title: String(tk.title ?? "").trim() || "Complete weekly milestone",
            category: sanitizeCategory(tk.category),
            weeklyTarget:
              String(tk.weeklyTarget ?? "").trim() || "3 hrs/wk",
            completed: false,
          };
        });

      return {
        id: `phase-${mIdx + 1}`,
        phaseTitle:
          String(item.phaseTitle ?? "").trim() || `Phase ${mIdx + 1}`,
        timeframe:
          String(item.timeframe ?? "").trim() || `Sem ${input.currentSemester + mIdx}`,
        theme: String(item.theme ?? "").trim() || "Core Execution",
        tasks,
      };
    });

  const rawSkills = Array.isArray(parsed.skillChecklist)
    ? parsed.skillChecklist
    : [];
  const skillChecklist: RoadmapSkillItem[] = rawSkills
    .slice(0, 12)
    .map((s, idx) => {
      const sk = (s ?? {}) as Record<string, unknown>;
      return {
        id: `sk-${idx + 1}`,
        skill: String(sk.skill ?? "").trim() || input.coreSubjects[0] || "Core Skill",
        priority: sk.priority === "good_to_have" ? "good_to_have" : "must_have",
        status: "todo",
      };
    });

  const rawProjects = Array.isArray(parsed.projectIdeas)
    ? parsed.projectIdeas
    : [];
  const projectIdeas: RoadmapProjectBlueprint[] = rawProjects
    .slice(0, 4)
    .map((p) => {
      const pr = (p ?? {}) as Record<string, unknown>;
      return {
        title: String(pr.title ?? "").trim() || "Engineering Capstone Project",
        stack:
          String(pr.stack ?? "").trim() ||
          input.toolsAndStandards.slice(0, 3).join(", "),
        outcome:
          String(pr.outcome ?? "").trim() ||
          "Demonstrates measurable engineering performance and architecture.",
      };
    });

  return {
    title:
      typeof parsed.title === "string" && parsed.title.trim()
        ? parsed.title.trim().slice(0, 150)
        : `${input.branchCode} ${input.targetRole} Roadmap`,
    aiSummary:
      typeof parsed.aiSummary === "string" && parsed.aiSummary.trim()
        ? parsed.aiSummary.trim()
        : `Structured roadmap tailored for ${input.targetRole} starting in Semester ${input.currentSemester}.`,
    milestones,
    skillChecklist,
    projectIdeas,
    modelUsed: GEMINI_COACH_MODEL,
  };
}
