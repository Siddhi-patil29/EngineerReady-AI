import { GoogleGenAI, Type } from "@google/genai";
import {
  GEMINI_COACH_MODEL,
  isGeminiConfigured,
  normalizeList,
} from "@/lib/gemini/client";
import type { AnalyticsTelemetry } from "@/lib/analytics/compute";

export interface AnalyticsPriorityGap {
  area: string;
  currentScore: number;
  targetScore: number;
  impact: string;
  action: string;
}

export interface AnalyticsWeeklyAction {
  dayRange: string;
  focusModule: string;
  task: string;
  metricGoal: string;
}

export interface GeneratedAnalyticsBrief {
  executiveSummary: string;
  strengths: string[];
  priorityGaps: AnalyticsPriorityGap[];
  weeklyActionPlan: AnalyticsWeeklyAction[];
  modelUsed: string;
}

/**
 * Generates an evidence-backed cross-module Readiness Diagnostic Brief via Gemini
 * using the student's real aggregated metrics across Communication, Interviews,
 * Resumes, Mock Tests, Roadmaps, and Placement Prep.
 */
export async function generateAnalyticsBriefWithGemini(
  telemetry: AnalyticsTelemetry
): Promise<GeneratedAnalyticsBrief> {
  if (!isGeminiConfigured()) {
    throw new Error("GEMINI_NOT_CONFIGURED");
  }

  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY!.trim() });

  const systemInstruction = `You are a Principal Engineering Career Strategist & Placement Readiness Analyst inside EngineerReady AI.
Analyze the student's real cross-module performance telemetry accurately without inventing completed sessions, test scores, or projects that do not appear in the data.
- If a module has 0 recorded sessions/evidence, state honestly that baseline data is missing there and make completing a baseline session in that module an immediate action item.
- Reference concrete scores, filler-word stats, topic accuracies, or ATS gaps directly from the telemetry provided.
- Tailor every insight to the student's Engineering Branch (${telemetry.branchName}) and Target Role (${telemetry.targetRole}).`;

  const pillarLines = telemetry.pillars
    .map(
      (p) =>
        `- ${p.label} (weight ${p.weightPercent}%): current ${p.score}/100 vs target ${p.benchmarkTarget}/100 | evidence: ${p.evidenceCount} (${p.detail})`
    )
    .join("\n");

  const weakTopicLines =
    telemetry.testDiagnostics.weakTopics.length > 0
      ? telemetry.testDiagnostics.weakTopics
          .map((t) => `${t.topic} (${t.accuracy}%, ${t.correct}/${t.total})`)
          .join(", ")
      : "No weak test topics recorded yet";

  const strongTopicLines =
    telemetry.testDiagnostics.strongTopics.length > 0
      ? telemetry.testDiagnostics.strongTopics
          .map((t) => `${t.topic} (${t.accuracy}%, ${t.correct}/${t.total})`)
          .join(", ")
      : "No strong test topics recorded yet";

  const funnelLine = telemetry.funnel
    .filter((f) => f.count > 0)
    .map((f) => `${f.label}: ${f.count}`)
    .join(", ");

  const prompt = `Generate a structured Readiness Diagnostic Brief for this engineering student:

Branch: ${telemetry.branchName} (${telemetry.branchCode})
Target Role: ${telemetry.targetRole}
Composite Engineering Readiness Index: ${telemetry.readinessIndex}/100 (${telemetry.readinessTier})
Total Evidence Items Recorded: ${telemetry.totalEvidenceCount} (${telemetry.sessionsLast30Days} in last 30 days)
Evaluated Assessment Average: ${telemetry.evaluatedAverage !== null ? `${telemetry.evaluatedAverage}/100` : "No evaluated sessions yet"}

5 Readiness Pillars:
${pillarLines}

Module Telemetry Details:
- Communication Coach (${telemetry.counts.communication} drills): clarity ${telemetry.communicationDiagnostics.avgClarity}%, structure ${telemetry.communicationDiagnostics.avgStructure}%, technical precision ${telemetry.communicationDiagnostics.avgTechnicalPrecision}%, avg words ${telemetry.communicationDiagnostics.avgWordsPerResponse}, avg fillers ${telemetry.communicationDiagnostics.avgFillersPerResponse}
- Mock Interviews (${telemetry.counts.interviewsCompleted} completed / ${telemetry.counts.interviewsTotal} total): technical ${telemetry.interviewDiagnostics.avgTechnical}%, problem-solving ${telemetry.interviewDiagnostics.avgProblemSolving}%, communication ${telemetry.interviewDiagnostics.avgCommunication}%, latest verdict: ${telemetry.interviewDiagnostics.latestHireReadiness ?? "None yet"}
- Resume & ATS (${telemetry.counts.resumesScored} scored / ${telemetry.counts.resumesTotal} total): best ATS ${telemetry.resumeDiagnostics.bestAtsScore ?? "Unscored"}, latest ATS ${telemetry.resumeDiagnostics.latestAtsScore ?? "Unscored"}
- Mock Tests (${telemetry.counts.testsCompleted} completed): avg ${telemetry.testDiagnostics.avgScore}%, best ${telemetry.testDiagnostics.bestScore ?? "N/A"}, pace ${telemetry.testDiagnostics.avgSecondsPerQuestion ?? "N/A"}s/question
  Strong Topics: ${strongTopicLines}
  Weak Topics: ${weakTopicLines}
- Placement Funnel (${telemetry.counts.applicationsTotal} apps, ${telemetry.counts.playbooksTotal} playbooks, ${telemetry.counts.roadmapsTotal} roadmaps): ${funnelLine || "No tracked applications yet"}

Return strict JSON matching the schema:
- executiveSummary: 2-3 sharp sentences diagnosing current standing, strongest signal, and highest-leverage gap.
- strengths: 3 to 4 concise evidence-based strength bullets.
- priorityGaps: exactly 3 prioritized gaps ordered by impact on readinessIndex.
- weeklyActionPlan: 4 actionable blocks covering a 7-day sprint (e.g., Days 1-2, Days 3-4, Days 5-6, Day 7) mapped directly to EngineerReady modules.`;

  const response = await ai.models.generateContent({
    model: GEMINI_COACH_MODEL,
    contents: prompt,
    config: {
      systemInstruction,
      temperature: 0.35,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          executiveSummary: { type: Type.STRING },
          strengths: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          priorityGaps: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                area: { type: Type.STRING },
                currentScore: { type: Type.NUMBER },
                targetScore: { type: Type.NUMBER },
                impact: { type: Type.STRING },
                action: { type: Type.STRING },
              },
              required: [
                "area",
                "currentScore",
                "targetScore",
                "impact",
                "action",
              ],
            },
          },
          weeklyActionPlan: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                dayRange: { type: Type.STRING },
                focusModule: { type: Type.STRING },
                task: { type: Type.STRING },
                metricGoal: { type: Type.STRING },
              },
              required: ["dayRange", "focusModule", "task", "metricGoal"],
            },
          },
        },
        required: [
          "executiveSummary",
          "strengths",
          "priorityGaps",
          "weeklyActionPlan",
        ],
      },
    },
  });

  const text = response.text?.trim();
  if (!text) {
    throw new Error("Empty response from Gemini API.");
  }

  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(text) as Record<string, unknown>;
  } catch {
    throw new Error("Gemini returned malformed JSON.");
  }

  const clampPct = (val: unknown) => {
    const n = Number(val);
    return Number.isFinite(n) ? Math.max(0, Math.min(100, Math.round(n))) : 0;
  };

  const priorityGaps: AnalyticsPriorityGap[] = Array.isArray(parsed.priorityGaps)
    ? parsed.priorityGaps
        .map((item) => {
          const obj = item as Record<string, unknown>;
          return {
            area:
              typeof obj.area === "string" && obj.area.trim()
                ? obj.area.trim()
                : "Readiness Calibration",
            currentScore: clampPct(obj.currentScore),
            targetScore: clampPct(obj.targetScore) || 80,
            impact:
              typeof obj.impact === "string" && obj.impact.trim()
                ? obj.impact.trim()
                : "High impact on target role shortlist readiness",
            action:
              typeof obj.action === "string" && obj.action.trim()
                ? obj.action.trim()
                : "Complete focused timed practice and review rubric feedback.",
          };
        })
        .slice(0, 4)
    : [];

  const weeklyActionPlan: AnalyticsWeeklyAction[] = Array.isArray(
    parsed.weeklyActionPlan
  )
    ? parsed.weeklyActionPlan
        .map((item) => {
          const obj = item as Record<string, unknown>;
          return {
            dayRange:
              typeof obj.dayRange === "string" && obj.dayRange.trim()
                ? obj.dayRange.trim()
                : "Days 1-2",
            focusModule:
              typeof obj.focusModule === "string" && obj.focusModule.trim()
                ? obj.focusModule.trim()
                : "Mock Tests",
            task:
              typeof obj.task === "string" && obj.task.trim()
                ? obj.task.trim()
                : "Run a targeted baseline assessment.",
            metricGoal:
              typeof obj.metricGoal === "string" && obj.metricGoal.trim()
                ? obj.metricGoal.trim()
                : "Score 75%+",
          };
        })
        .slice(0, 5)
    : [];

  return {
    executiveSummary:
      typeof parsed.executiveSummary === "string" && parsed.executiveSummary.trim()
        ? parsed.executiveSummary.trim()
        : `Your current Composite Readiness Index for ${telemetry.targetRole} (${telemetry.branchCode}) stands at ${telemetry.readinessIndex}/100 across ${telemetry.totalEvidenceCount} recorded items.`,
    strengths: normalizeList(
      parsed.strengths,
      "Active engagement with structured placement preparation across modules."
    ),
    priorityGaps,
    weeklyActionPlan,
    modelUsed: GEMINI_COACH_MODEL,
  };
}
