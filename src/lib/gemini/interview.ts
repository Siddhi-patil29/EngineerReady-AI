import { GoogleGenAI, Type } from "@google/genai";
import {
  clampScore,
  GEMINI_COACH_MODEL,
  isGeminiConfigured,
  normalizeList,
} from "@/lib/gemini/client";

export type InterviewType =
  | "technical"
  | "hr_behavioral"
  | "core_fundamentals"
  | "mixed";

export type InterviewDifficulty = "internship" | "entry_level" | "advanced";

export interface InterviewTurn {
  index: number;
  topic: string;
  question: string;
  answer?: string;
  turnScore?: number;
  turnFeedback?: string;
  missingConcepts?: string[];
}

export interface InterviewConfigContext {
  branchName: string;
  branchCode: string;
  coreSubjects: string[];
  interviewFocus: string;
  interviewType: InterviewType;
  difficulty: InterviewDifficulty;
  targetRole: string;
  resumeContext?: string;
}

const ROUND_DESCRIPTIONS: Record<InterviewType, string> = {
  technical: "Applied technical engineering & system/design problem solving",
  core_fundamentals: "Core branch engineering principles, theory, and standards",
  hr_behavioral: "Behavioral STAR, teamwork, ownership, and conflict resolution",
  mixed: "Balanced mix of core technical, design tradeoff, and behavioral probes",
};

const LEVEL_DESCRIPTIONS: Record<InterviewDifficulty, string> = {
  internship: "Summer / pre-final year engineering intern level",
  entry_level: "New graduate / entry-level engineer (0-1 years)",
  advanced: "High-bar product / core R&D engineer interview",
};

export async function generateOpeningQuestion(
  ctx: InterviewConfigContext
): Promise<{ topic: string; question: string }> {
  if (!isGeminiConfigured()) {
    throw new Error("GEMINI_NOT_CONFIGURED");
  }

  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY!.trim() });

  const prompt = `You are a senior engineering interviewer conducting Question 1 of a mock interview.
Candidate Track: ${ctx.branchName} (${ctx.branchCode})
Core Subjects: ${ctx.coreSubjects.join(", ")}
Branch Focus: ${ctx.interviewFocus}
Target Role: ${ctx.targetRole}
Round Type: ${ROUND_DESCRIPTIONS[ctx.interviewType]}
Difficulty: ${LEVEL_DESCRIPTIONS[ctx.difficulty]}
${
  ctx.resumeContext?.trim()
    ? `\nCandidate Resume Context:\n${ctx.resumeContext.trim()}\n\nAsk ONE crisp opening interview question directly grounded in a project, internship, or core skill listed on the candidate's resume above, tailored to ${ctx.targetRole}. Keep it focused (2-4 sentences max).`
    : `\nAsk ONE crisp, realistic opening interview question tailored to this branch, role, and round type. Keep the question focused (2-4 sentences max) so the candidate can answer verbally or in writing within 1-2 minutes.`
}`;

  const res = await ai.models.generateContent({
    model: GEMINI_COACH_MODEL,
    contents: prompt,
    config: {
      temperature: 0.4,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          topic: {
            type: Type.STRING,
            description: "Short 2-5 word topic label for this question.",
          },
          question: {
            type: Type.STRING,
            description: "The interview question to ask the candidate.",
          },
        },
        required: ["topic", "question"],
      },
    },
  });

  if (!res.text) {
    throw new Error("Empty response from Gemini.");
  }

  const parsed = JSON.parse(res.text) as { topic?: string; question?: string };
  return {
    topic: parsed.topic?.trim() || "Core Engineering Foundation",
    question:
      parsed.question?.trim() ||
      `Walk me through a core ${ctx.branchCode} project or technical problem relevant to ${ctx.targetRole} and explain the hardest engineering tradeoff you made.`,
  };
}

export interface AdvanceInterviewResult {
  turnScore: number;
  turnFeedback: string;
  missingConcepts: string[];
  nextTopic?: string;
  nextQuestion?: string;
  finalEvaluation?: {
    technicalScore: number;
    problemSolvingScore: number;
    communicationScore: number;
    overallScore: number;
    hireReadiness: "Strong Ready" | "Ready with Polish" | "Needs Focused Prep";
    strengths: string[];
    gaps: string[];
    finalSummary: string;
  };
}

function normalizeHireReadiness(
  raw: unknown,
  overallScore: number
): "Strong Ready" | "Ready with Polish" | "Needs Focused Prep" {
  if (
    raw === "Strong Ready" ||
    raw === "Ready with Polish" ||
    raw === "Needs Focused Prep"
  ) {
    return raw;
  }
  if (overallScore >= 80) return "Strong Ready";
  if (overallScore >= 60) return "Ready with Polish";
  return "Needs Focused Prep";
}

export async function evaluateTurnAndAdvance(input: {
  context: InterviewConfigContext;
  transcript: InterviewTurn[];
  totalQuestions: number;
  hasCustomNextQuestion?: boolean;
}): Promise<AdvanceInterviewResult> {
  if (!isGeminiConfigured()) {
    throw new Error("GEMINI_NOT_CONFIGURED");
  }

  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY!.trim() });
  const currentTurn = input.transcript[input.transcript.length - 1];
  const hasMoreQuestions = input.transcript.length < input.totalQuestions;
  const shouldGenerateNext = hasMoreQuestions && !input.hasCustomNextQuestion;

  const transcriptText = input.transcript
    .map(
      (t) =>
        `Q${t.index + 1} [${t.topic}]: ${t.question}\nCandidate Answer: ${
          t.answer ?? "(no answer)"
        }`
    )
    .join("\n\n");

  const prompt = `You are a senior engineering interviewer evaluating a candidate's latest answer and managing the interview flow.
Candidate Track: ${input.context.branchName} (${input.context.branchCode})
Core Subjects: ${input.context.coreSubjects.join(", ")}
Target Role: ${input.context.targetRole}
Round Type: ${ROUND_DESCRIPTIONS[input.context.interviewType]}
Difficulty: ${LEVEL_DESCRIPTIONS[input.context.difficulty]}
Progress: Answered ${input.transcript.length} of ${input.totalQuestions} questions.
${
  input.context.resumeContext?.trim()
    ? `\nCandidate Resume Context:\n${input.context.resumeContext.trim()}\n`
    : ""
}
Full Transcript So Far:
${transcriptText}

Instructions:
1. Evaluate ONLY the candidate's latest answer (Q${currentTurn.index + 1}) honestly and rigorously on a 0-100 integer scale (turnScore), provide 2-3 sentences of specific turnFeedback grounded strictly in what the candidate actually said, and list 1-3 missingConcepts or deeper points they should have covered.
2. ${
    shouldGenerateNext
      ? `Generate the NEXT question (Q${
          input.transcript.length + 1
        } of ${input.totalQuestions}): either an adaptive follow-up probing a gap in Q${
          currentTurn.index + 1
        }, or a fresh topic from ${input.context.branchCode} (${ROUND_DESCRIPTIONS[input.context.interviewType]}) not yet covered.`
      : hasMoreQuestions
        ? `The candidate has already queued their own next practice question, so do NOT generate a next question—only return the turn evaluation above.`
        : `This was the FINAL question. Provide the complete end-of-interview scorecard across all ${input.totalQuestions} turns: technicalScore (0-100), problemSolvingScore (0-100), communicationScore (0-100), overallScore (0-100), hireReadiness ("Strong Ready" | "Ready with Polish" | "Needs Focused Prep"), 2-4 concrete strengths, 2-4 specific technical/communication gaps, and a concise 2-3 sentence finalSummary.`
  }`;

  const schemaProperties: Record<string, unknown> = {
    turnScore: {
      type: Type.INTEGER,
      description: "Score for the latest answer from 0 to 100.",
    },
    turnFeedback: {
      type: Type.STRING,
      description: "Specific constructive feedback on the latest answer.",
    },
    missingConcepts: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: "1 to 3 concepts or details missing from the latest answer.",
    },
  };

  const requiredFields = ["turnScore", "turnFeedback", "missingConcepts"];

  if (shouldGenerateNext) {
    schemaProperties.nextTopic = {
      type: Type.STRING,
      description: "Short 2-5 word topic label for the next question.",
    };
    schemaProperties.nextQuestion = {
      type: Type.STRING,
      description: "Next adaptive interview question.",
    };
    requiredFields.push("nextTopic", "nextQuestion");
  } else if (!hasMoreQuestions) {
    schemaProperties.technicalScore = {
      type: Type.INTEGER,
      description: "Overall technical depth score 0 to 100.",
    };
    schemaProperties.problemSolvingScore = {
      type: Type.INTEGER,
      description: "Overall problem solving & tradeoff reasoning score 0 to 100.",
    };
    schemaProperties.communicationScore = {
      type: Type.INTEGER,
      description: "Overall clarity & structured delivery score 0 to 100.",
    };
    schemaProperties.overallScore = {
      type: Type.INTEGER,
      description: "Composite interview score 0 to 100.",
    };
    schemaProperties.hireReadiness = {
      type: Type.STRING,
      description:
        "Must be one of: Strong Ready, Ready with Polish, Needs Focused Prep.",
    };
    schemaProperties.strengths = {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    };
    schemaProperties.gaps = {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    };
    schemaProperties.finalSummary = {
      type: Type.STRING,
    };
    requiredFields.push(
      "technicalScore",
      "problemSolvingScore",
      "communicationScore",
      "overallScore",
      "hireReadiness",
      "strengths",
      "gaps",
      "finalSummary"
    );
  }

  const res = await ai.models.generateContent({
    model: GEMINI_COACH_MODEL,
    contents: prompt,
    config: {
      temperature: 0.3,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: schemaProperties,
        required: requiredFields,
      },
    },
  });

  if (!res.text) {
    throw new Error("Empty response from Gemini.");
  }

  const parsed = JSON.parse(res.text) as Record<string, unknown>;

  const result: AdvanceInterviewResult = {
    turnScore: clampScore(parsed.turnScore),
    turnFeedback:
      typeof parsed.turnFeedback === "string" && parsed.turnFeedback.trim()
        ? parsed.turnFeedback.trim()
        : "Answer recorded and evaluated.",
    missingConcepts: normalizeList(
      parsed.missingConcepts,
      "Provide concrete constraints and measurable verification."
    ),
  };

  if (shouldGenerateNext) {
    result.nextTopic =
      typeof parsed.nextTopic === "string" && parsed.nextTopic.trim()
        ? parsed.nextTopic.trim()
        : "Follow-up Engineering Probe";
    result.nextQuestion =
      typeof parsed.nextQuestion === "string" && parsed.nextQuestion.trim()
        ? parsed.nextQuestion.trim()
        : `Building on your previous answer, what failure mode or edge case would you test first for ${input.context.targetRole}?`;
  } else if (!hasMoreQuestions) {
    const overallScore = clampScore(parsed.overallScore);
    result.finalEvaluation = {
      technicalScore: clampScore(parsed.technicalScore),
      problemSolvingScore: clampScore(parsed.problemSolvingScore),
      communicationScore: clampScore(parsed.communicationScore),
      overallScore,
      hireReadiness: normalizeHireReadiness(parsed.hireReadiness, overallScore),
      strengths: normalizeList(
        parsed.strengths,
        "Completed all interview rounds cleanly."
      ),
      gaps: normalizeList(
        parsed.gaps,
        "Deepen quantitative tradeoff justification."
      ),
      finalSummary:
        typeof parsed.finalSummary === "string" && parsed.finalSummary.trim()
          ? parsed.finalSummary.trim()
          : "Mock interview completed across all rounds.",
    };
  }

  return result;
}
