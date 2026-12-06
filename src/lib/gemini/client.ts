import { GoogleGenAI, Type } from "@google/genai";

export const GEMINI_COACH_MODEL = "gemini-3.5-flash-lite";
export const GEMINI_FALLBACK_MODELS = [
  "gemini-2.5-flash",
  "gemini-2.5-flash-lite",
] as const;

export function isTransientGeminiError(err: unknown): boolean {
  const status =
    typeof err === "object" && err !== null && "status" in err
      ? Number((err as { status?: unknown }).status)
      : NaN;
  if (status === 429 || status === 502 || status === 503 || status === 504) {
    return true;
  }
  const msg = err instanceof Error ? err.message : String(err ?? "");
  return /503|429|UNAVAILABLE|RESOURCE_EXHAUSTED|high demand|overloaded|temporarily/i.test(
    msg
  );
}

/**
 * Returns a GoogleGenAI client whose `models.generateContent` automatically
 * falls back across healthy Gemini Flash models on transient 503/429 spikes.
 */
export function createGeminiClient(): GoogleGenAI {
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY!.trim() });
  const rawGenerateContent = ai.models.generateContent.bind(ai.models);

  ai.models.generateContent = (async (
    params: Parameters<GoogleGenAI["models"]["generateContent"]>[0]
  ) => {
    const modelsToTry = [
      params.model,
      ...GEMINI_FALLBACK_MODELS.filter((m) => m !== params.model),
    ];

    let lastError: unknown;
    for (let i = 0; i < modelsToTry.length; i++) {
      try {
        return await rawGenerateContent({ ...params, model: modelsToTry[i] });
      } catch (err) {
        lastError = err;
        if (!isTransientGeminiError(err) || i === modelsToTry.length - 1) {
          throw err;
        }
        await new Promise((resolve) => setTimeout(resolve, 450 * (i + 1)));
      }
    }
    throw lastError;
  }) as GoogleGenAI["models"]["generateContent"];

  return ai;
}

export function isGeminiConfigured(): boolean {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return false;
  const trimmed = key.trim();
  if (!trimmed || trimmed.includes("your-gemini-api-key")) {
    return false;
  }
  return true;
}

export interface TextMetrics {
  wordCount: number;
  fillerWordCount: number;
}

const FILLER_PATTERNS = [
  /\bum+\b/gi,
  /\buh+\b/gi,
  /\berm+\b/gi,
  /\byou know\b/gi,
  /\bkind of\b/gi,
  /\bsort of\b/gi,
  /\bbasically\b/gi,
  /\bactually\b/gi,
  /\bliterally\b/gi,
  /\blike\b/gi,
];

export function countWordsAndFillers(text: string): TextMetrics {
  const trimmed = text.trim();
  const wordCount = trimmed ? trimmed.split(/\s+/).length : 0;

  let fillerWordCount = 0;
  for (const pattern of FILLER_PATTERNS) {
    const matches = trimmed.match(pattern);
    if (matches) {
      fillerWordCount += matches.length;
    }
  }

  return { wordCount, fillerWordCount };
}

export interface CommunicationEvaluationInput {
  branchName: string;
  branchCode: string;
  promptCategory: string;
  promptTitle: string;
  promptQuestion: string;
  studentResponse: string;
  targetRole?: string | null;
  resumeContext?: string | null;
  durationSeconds?: number | null;
  wordsPerMinute?: number | null;
  pauseCount?: number | null;
}

export interface CommunicationEvaluationResult {
  clarityScore: number;
  structureScore: number;
  technicalPrecisionScore: number;
  overallScore: number;
  coachSummary: string;
  strengths: string[];
  improvements: string[];
  grammarAndVocab: string[];
  improvedRewrite: string;
  modelUsed: string;
}

export function clampScore(value: unknown): number {
  const num = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(num)) return 0;
  return Math.max(0, Math.min(100, Math.round(num)));
}

export function normalizeList(items: unknown, fallback: string): string[] {
  if (!Array.isArray(items)) return [fallback];
  const cleaned = items
    .map((item) => (typeof item === "string" ? item.trim() : ""))
    .filter(Boolean)
    .slice(0, 5);
  return cleaned.length > 0 ? cleaned : [fallback];
}

export async function evaluateCommunicationWithGemini(
  input: CommunicationEvaluationInput
): Promise<CommunicationEvaluationResult> {
  if (!isGeminiConfigured()) {
    throw new Error("GEMINI_NOT_CONFIGURED");
  }

  const ai = createGeminiClient();

  const systemInstruction = `You are a senior engineering hiring manager and technical communication coach evaluating an engineering student's interview response.
Be constructive, specific, and grounded strictly in what the student actually wrote.
Never invent metrics or project achievements that the student did not mention—if metrics are missing, point out where quantifiable metrics would strengthen the answer and use placeholders like [X%] in the improved rewrite when needed.
Evaluate along three dimensions (0 to 100):
- clarityScore: conciseness, logical flow, absence of rambling or vague filler.
- structureScore: clear framing (e.g., STAR for behavioral, Problem -> Approach -> Tradeoff -> Result for technical pitches).
- technicalPrecisionScore: accurate engineering terminology, concrete constraints, and domain rigor for ${input.branchName} (${input.branchCode}).
Compute overallScore as a balanced weighted summary (0 to 100).
IMPORTANT HONESTY CONSTRAINT: Evaluate ONLY the written/transcribed text and provided timing/pause telemetry. NEVER claim pronunciation grading, accent scoring, or vocal emotion analysis.`;

  const deliveryContextLine =
    input.durationSeconds && input.durationSeconds > 0
      ? `\nRecorded Timing Telemetry: ${input.durationSeconds}s active speech${
          input.wordsPerMinute ? ` (~${input.wordsPerMinute} words/minute)` : ""
        }${
          typeof input.pauseCount === "number"
            ? `, ${input.pauseCount} recorded pause(s)`
            : ""
        }. (Benchmark engineering interview pace: ~120-160 WPM).`
      : "";

  const userPrompt = `Engineering Branch: ${input.branchName} (${input.branchCode})
Target Role: ${input.targetRole || "Entry-level Engineer / Intern"}
Category: ${input.promptCategory}
Prompt Title: ${input.promptTitle}
Question Asked: ${input.promptQuestion}${deliveryContextLine}
${
  input.resumeContext?.trim()
    ? `\nCandidate Resume Context (verify consistency and depth against their actual CV):\n${input.resumeContext.trim()}\n`
    : ""
}
Student Response:
"""
${input.studentResponse}
"""

Provide an honest rubric evaluation, 2-4 specific strengths, 2-4 high-leverage structural/technical improvements, 2-3 specific grammar & technical vocabulary upgrades ("grammarAndVocab"), a concise 2-sentence executive summary, and a polished model rewrite of the student's response.`;

  const response = await ai.models.generateContent({
    model: GEMINI_COACH_MODEL,
    contents: userPrompt,
    config: {
      systemInstruction,
      temperature: 0.3,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          clarityScore: {
            type: Type.INTEGER,
            description: "Clarity score on a 0 to 100 integer scale.",
          },
          structureScore: {
            type: Type.INTEGER,
            description: "Structure score on a 0 to 100 integer scale.",
          },
          technicalPrecisionScore: {
            type: Type.INTEGER,
            description: "Technical precision score on a 0 to 100 integer scale.",
          },
          overallScore: {
            type: Type.INTEGER,
            description: "Overall communication score on a 0 to 100 integer scale.",
          },
          coachSummary: { type: Type.STRING },
          strengths: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          improvements: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          grammarAndVocab: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          improvedRewrite: { type: Type.STRING },
        },
        required: [
          "clarityScore",
          "structureScore",
          "technicalPrecisionScore",
          "overallScore",
          "coachSummary",
          "strengths",
          "improvements",
          "grammarAndVocab",
          "improvedRewrite",
        ],
      },
    },
  });

  const rawText = response.text;
  if (!rawText) {
    throw new Error("Empty response returned by Gemini API.");
  }

  const parsed = JSON.parse(rawText) as Record<string, unknown>;

  return {
    clarityScore: clampScore(parsed.clarityScore),
    structureScore: clampScore(parsed.structureScore),
    technicalPrecisionScore: clampScore(parsed.technicalPrecisionScore),
    overallScore: clampScore(parsed.overallScore),
    coachSummary:
      typeof parsed.coachSummary === "string" && parsed.coachSummary.trim()
        ? parsed.coachSummary.trim()
        : "Evaluation completed.",
    strengths: normalizeList(
      parsed.strengths,
      "Demonstrated willingness to tackle the technical prompt."
    ),
    improvements: normalizeList(
      parsed.improvements,
      "Add concrete engineering constraints and measurable results."
    ),
    grammarAndVocab: normalizeList(
      parsed.grammarAndVocab,
      "Replace vague phrasing with active engineering verbs (e.g., implemented, calibrated, reduced)."
    ),
    improvedRewrite:
      typeof parsed.improvedRewrite === "string" && parsed.improvedRewrite.trim()
        ? parsed.improvedRewrite.trim()
        : input.studentResponse.trim(),
    modelUsed: GEMINI_COACH_MODEL,
  };
}

export async function transcribeAudioWithGemini(input: {
  base64Audio: string;
  mimeType: string;
  branchName?: string;
}): Promise<string> {
  if (!isGeminiConfigured()) {
    throw new Error("GEMINI_NOT_CONFIGURED");
  }

  const ai = createGeminiClient();
  const branchHint = input.branchName
    ? `The speaker is an engineering student (${input.branchName}) answering an interview question.`
    : "The speaker is an engineering student answering an interview question.";

  const response = await ai.models.generateContent({
    model: GEMINI_COACH_MODEL,
    contents: [
      {
        role: "user",
        parts: [
          {
            inlineData: {
              mimeType: input.mimeType,
              data: input.base64Audio,
            },
          },
          {
            text: `${branchHint} Transcribe the spoken words verbatim, preserving natural punctuation and technical engineering terms (and keeping filler words if spoken). Return only the transcript text. If there is only silence or no intelligible speech, reply with exactly: [NO_SPEECH]`,
          },
        ],
      },
    ],
    config: {
      temperature: 0.1,
    },
  });

  const text = response.text?.trim() ?? "";
  if (!text || text === "[NO_SPEECH]") {
    return "";
  }
  return text;
}

/**
 * Generates a communication coaching prompt directly from the student's saved resume.
 */
export async function generateResumeCoachPromptWithGemini(input: {
  branchName: string;
  branchCode: string;
  promptCategory: string;
  targetRole?: string;
  resumeContext: string;
}): Promise<{ title: string; question: string }> {
  if (!isGeminiConfigured()) {
    throw new Error("GEMINI_NOT_CONFIGURED");
  }

  const ai = createGeminiClient();

  const response = await ai.models.generateContent({
    model: GEMINI_COACH_MODEL,
    contents: `You are a senior engineering communication coach. Create ONE realistic interview speaking prompt specifically grounded in a project, skill, or internship from this student's resume.
Branch: ${input.branchName} (${input.branchCode})
Category: ${input.promptCategory}
Target Role: ${input.targetRole || "Graduate Engineer"}

Student Resume:
${input.resumeContext}

Rules: Reference concrete project/tool names from the resume so the student practices explaining their own real work clearly in 60-90 seconds.`,
    config: {
      temperature: 0.45,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: {
            type: Type.STRING,
            description: "Concise 3-7 word prompt title naming the project or skill.",
          },
          question: {
            type: Type.STRING,
            description: "Crisp 1-3 sentence speaking prompt grounded in their resume.",
          },
        },
        required: ["title", "question"],
      },
    },
  });

  const parsed = JSON.parse(response.text || "{}") as {
    title?: string;
    question?: string;
  };

  return {
    title: parsed.title?.trim().slice(0, 180) || "Resume Project Defense",
    question:
      parsed.question?.trim() ||
      "Walk me through the architecture, engineering constraints, and measurable outcomes of the top project on your resume.",
  };
}
