import { GoogleGenAI, Type } from "@google/genai";
import { GEMINI_COACH_MODEL, isGeminiConfigured } from "@/lib/gemini/client";

export type MockTestCategory =
  | "core_subjects"
  | "quantitative_aptitude"
  | "logical_verbal"
  | "full_placement";

export type MockTestDifficulty = "foundation" | "placement_ready" | "advanced";

export interface MockTestQuestion {
  id: string;
  topic: string;
  prompt: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanation: string;
}

export interface SanitizedMockTestQuestion {
  id: string;
  topic: string;
  prompt: string;
  options: [string, string, string, string];
  correctIndex?: number;
  explanation?: string;
}

export interface TopicAccuracyItem {
  topic: string;
  correct: number;
  total: number;
  accuracy: number;
}

export interface GenerateMockTestInput {
  branchName: string;
  branchCode: string;
  coreSubjects: string[];
  toolsAndStandards: string[];
  testCategory: MockTestCategory;
  difficulty: MockTestDifficulty;
  topicFocus?: string;
  questionCount: number;
}

export interface GenerateDiagnosticInput {
  branchName: string;
  branchCode: string;
  testCategory: MockTestCategory;
  difficulty: MockTestDifficulty;
  scorePercentage: number;
  correctCount: number;
  questionCount: number;
  topicBreakdown: TopicAccuracyItem[];
}

const CATEGORY_GUIDE: Record<MockTestCategory, string> = {
  core_subjects:
    "Focus strictly on core engineering syllabus fundamentals, numerical problem solving, edge cases, standards, and practical system behavior for the student's branch.",
  quantitative_aptitude:
    "Focus on campus-placement quantitative aptitude: probability, combinatorics, time-speed-distance, ratios, percentages, averages, sequences, and data interpretation.",
  logical_verbal:
    "Focus on logical reasoning, syllogisms, patterns, deduction puzzles, technical reading comprehension, and concise error-spotting suitable for engineering placement drives.",
  full_placement:
    "Create a balanced placement test mix: ~60% branch core engineering fundamentals & problem solving, ~25% quantitative aptitude, and ~15% logical/analytical reasoning.",
};

const DIFFICULTY_GUIDE: Record<MockTestDifficulty, string> = {
  foundation:
    "1st/2nd-year core concepts and direct single-step placement screening questions.",
  placement_ready:
    "Realistic graduate campus placement / internship assessment level requiring multi-step reasoning or applied engineering judgment.",
  advanced:
    "Challenging GATE-adjacent, edge-case engineering, or top-tier product/core-company analytical questions.",
};

function sanitizeQuestionsArray(
  raw: unknown,
  expectedCount: number
): MockTestQuestion[] {
  if (!Array.isArray(raw)) {
    throw new Error("Gemini returned an invalid questions list.");
  }

  const parsed: MockTestQuestion[] = [];
  for (let i = 0; i < raw.length && parsed.length < expectedCount; i++) {
    const item = raw[i] as Record<string, unknown>;
    const prompt = typeof item?.prompt === "string" ? item.prompt.trim() : "";
    const topic = typeof item?.topic === "string" ? item.topic.trim() : "";
    const explanation =
      typeof item?.explanation === "string" ? item.explanation.trim() : "";
    const rawOptions = Array.isArray(item?.options) ? item.options : [];
    const options = rawOptions
      .map((opt) => (typeof opt === "string" ? opt.trim() : ""))
      .filter(Boolean)
      .slice(0, 4);
    const rawIdx = Number(item?.correctIndex);

    if (
      prompt.length >= 10 &&
      options.length === 4 &&
      Number.isInteger(rawIdx) &&
      rawIdx >= 0 &&
      rawIdx <= 3
    ) {
      parsed.push({
        id: `q-${parsed.length + 1}`,
        topic: topic || "Core Engineering",
        prompt,
        options: [options[0], options[1], options[2], options[3]],
        correctIndex: rawIdx,
        explanation:
          explanation ||
          `Option ${String.fromCharCode(65 + rawIdx)} is the correct answer.`,
      });
    }
  }

  if (parsed.length < Math.min(3, expectedCount)) {
    throw new Error("Could not generate enough valid mock test questions.");
  }

  return parsed;
}

async function generateMockTestBatch(
  ai: GoogleGenAI,
  input: GenerateMockTestInput,
  batchCount: number,
  batchNote: string
): Promise<MockTestQuestion[]> {
  const focusNote = input.topicFocus?.trim()
    ? `Prioritize this specific focus topic where relevant: ${input.topicFocus.trim()}.`
    : "Cover a healthy spread across multiple subtopics without repeating similar questions.";

  const systemInstruction = `You are a senior engineering placement assessment designer creating multiple-choice questions for undergraduate and graduate engineering students.
Discipline: ${input.branchName} (${input.branchCode})
Core syllabus topics: ${input.coreSubjects.join(", ")}
Tools & standards: ${input.toolsAndStandards.join(", ")}
Category guidance: ${CATEGORY_GUIDE[input.testCategory]}
Difficulty guidance: ${DIFFICULTY_GUIDE[input.difficulty]}
${focusNote}
${batchNote}

Rules:
- Generate exactly ${batchCount} standalone multiple-choice questions.
- Every question must be crystal clear, unambiguous, technically accurate, and solvable without external figures or images.
- Provide exactly 4 plausible, distinct options per question (avoid lazy options like "All of the above" or "None of the above").
- Distribute correctIndex cleanly across 0, 1, 2, and 3 (do not always make index 0 or 1 correct).
- Include a concise 1–3 sentence explanation proving why correctIndex is right and why key distractors are wrong.`;

  const response = await ai.models.generateContent({
    model: GEMINI_COACH_MODEL,
    contents: `Generate ${batchCount} multiple-choice assessment questions for ${input.branchCode} (${input.testCategory}, ${input.difficulty}).`,
    config: {
      systemInstruction,
      temperature: 0.55,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          questions: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                topic: { type: Type.STRING },
                prompt: { type: Type.STRING },
                options: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                correctIndex: { type: Type.INTEGER },
                explanation: { type: Type.STRING },
              },
              required: [
                "topic",
                "prompt",
                "options",
                "correctIndex",
                "explanation",
              ],
            },
          },
        },
        required: ["questions"],
      },
    },
  });

  const rawText = response.text?.trim();
  if (!rawText) {
    throw new Error("Empty response returned by Gemini.");
  }

  let parsed: { questions?: unknown };
  try {
    parsed = JSON.parse(rawText) as { questions?: unknown };
  } catch {
    throw new Error("Failed to parse Gemini test JSON.");
  }

  return sanitizeQuestionsArray(parsed.questions, batchCount);
}

/**
 * Generates branch-specific multiple-choice mock test questions using Gemini.
 * Batches > 15 questions across parallel calls for speed and JSON reliability.
 */
export async function generateMockTestWithGemini(
  input: GenerateMockTestInput
): Promise<MockTestQuestion[]> {
  if (!isGeminiConfigured()) {
    throw new Error("GEMINI_NOT_CONFIGURED");
  }

  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY!.trim() });
  const totalWanted = Math.max(3, Math.min(30, Math.round(input.questionCount)));

  if (totalWanted <= 15) {
    return generateMockTestBatch(ai, input, totalWanted, "");
  }

  const firstHalf = Math.ceil(totalWanted / 2);
  const secondHalf = totalWanted - firstHalf;

  const [b1, b2] = await Promise.all([
    generateMockTestBatch(
      ai,
      input,
      firstHalf,
      "Part A: Focus on foundational concepts, analytical numericals, and core principles."
    ),
    generateMockTestBatch(
      ai,
      input,
      secondHalf,
      "Part B: Focus on applied engineering design scenarios, debugging/edge cases, and distinct subtopics."
    ),
  ]);

  return [...b1, ...b2].map((q, idx) => ({
    ...q,
    id: `q-${idx + 1}`,
  }));
}

/**
 * Generates a concise post-test study recommendation from topic-level accuracy.
 */
export async function generateTestDiagnosticWithGemini(
  input: GenerateDiagnosticInput
): Promise<string> {
  const weakest = [...input.topicBreakdown]
    .sort((a, b) => a.accuracy - b.accuracy)
    .slice(0, 2)
    .map((item) => `${item.topic} (${item.accuracy}%)`);

  const fallbackPlan =
    input.scorePercentage >= 75
      ? `Strong placement readiness (${input.correctCount}/${input.questionCount}, ${input.scorePercentage}%). Sharpen speed under timed pressure and revisit ${weakest[0] ?? "edge-case scenarios"} to aim for 90%+.`
      : `Scored ${input.correctCount}/${input.questionCount} (${input.scorePercentage}%). Prioritize structured revision on ${weakest.join(" and ") || "core fundamentals"} before attempting another timed placement test.`;

  if (!isGeminiConfigured()) {
    return fallbackPlan;
  }

  try {
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY!.trim() });
    const topicLines = input.topicBreakdown
      .map((t) => `- ${t.topic}: ${t.correct}/${t.total} (${t.accuracy}%)`)
      .join("\n");

    const response = await ai.models.generateContent({
      model: GEMINI_COACH_MODEL,
      contents: `Student Branch: ${input.branchName} (${input.branchCode})
Track: ${input.testCategory} | Difficulty: ${input.difficulty}
Final Score: ${input.correctCount}/${input.questionCount} (${input.scorePercentage}%)
Topic Accuracy:
${topicLines}

Write a concise, actionable 3-sentence study diagnostic highlighting strengths, exact weak topics to revise next, and one test-taking tactic.`,
      config: {
        temperature: 0.35,
      },
    });

    const summary = response.text?.trim();
    return summary || fallbackPlan;
  } catch {
    return fallbackPlan;
  }
}

/**
 * Strips answer keys from in-progress questions before returning them to the client.
 */
export function sanitizeQuestionsForClient(
  questions: MockTestQuestion[],
  revealAnswers: boolean
): SanitizedMockTestQuestion[] {
  if (revealAnswers) {
    return questions;
  }
  return questions.map(({ id, topic, prompt, options }) => ({
    id,
    topic,
    prompt,
    options,
  }));
}

export function sanitizeAttemptRecord<
  T extends { status: string; questions: unknown }
>(row: T): T {
  const isCompleted = row.status === "completed";
  const questions = Array.isArray(row.questions)
    ? sanitizeQuestionsForClient(row.questions as MockTestQuestion[], isCompleted)
    : [];
  return {
    ...row,
    questions,
  };
}
