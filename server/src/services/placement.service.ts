import { FieldValue } from "firebase-admin/firestore";
import { HttpError } from "../errors/http-error";
import { db } from "../firebase";
import { env } from "../config/env";
import { generatePlacementLevelJson } from "./gemini.service";
import { checkGeneratedQuestion, countWords } from "./question-check";
import { consumePlacementStart } from "./placement-rate-limit";
import { placementLevels, type PlacementAnswerInput, type PlacementLevel } from "./placement-schema";

type PlacementSkill = "grammar" | "vocabulary" | "reading";

export interface PlacementQuestion {
  questionId: string;
  level: PlacementLevel;
  skill: PlacementSkill;
  prompt: string;
  options: string[];
  answer: string;
  explanation: string;
  explanationVi: string;
  passage?: string;
}

interface PlacementModelQuestion {
  level: PlacementLevel;
  skill: PlacementSkill;
  question: unknown;
}

const LEVEL_CORRECT_THRESHOLD = 3;
const PASSAGE_MIN_WORDS = 40;
const PASSAGE_MAX_WORDS = 120;
const MIN_QUESTIONS_PER_LEVEL = 3;
type PlacementGenerator = (prompt: string, apiKey: string) => Promise<unknown>;
let placementGenerator: PlacementGenerator = generatePlacementLevelJson;

export function setPlacementGeneratorForTests(generator?: PlacementGenerator): void {
  placementGenerator = generator ?? generatePlacementLevelJson;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function classifyFirestoreError(error: unknown): string {
  const message = error instanceof Error ? error.message.toLowerCase() : "";
  if (message.includes("undefined")) return "firestore_undefined_field";
  if (message.includes("size") && (message.includes("maximum") || message.includes("limit") || message.includes("large"))) {
    return "firestore_document_too_large";
  }
  return "firestore_write_error";
}

function buildPlacementPrompt(level: PlacementLevel): string {
  const reading = level === "b1";
  return [
    `Create up to 4 original placement questions for level ${level} only. JSON shape: {"passage":"${reading ? "40-120 word English passage" : ""}","questions":[...]}.`,
    reading ? "Return exactly 1 grammar, 1 vocabulary, and 2 reading questions, all referencing that passage where relevant." : "Return exactly 2 grammar and 2 vocabulary questions. Do not include passage or reading questions.",
    `Each question must include level "${level}", skill, gameType "multiple_choice", prompt, four unique options, answer, explanation and explanationVi.`,
    "Every question has four unique options and exactly one answer that is one of those options. Do not reveal the answer in the prompt.",
    "Do not add fields beyond the requested shape.",
  ].join("\n");
}

function validateLevelOutput(value: unknown, level: PlacementLevel): PlacementModelQuestion[] {
  if (!isRecord(value) || !Array.isArray(value.questions)) throw new Error("invalid-shape");
  const passage = typeof value.passage === "string" ? value.passage.trim() : "";
  const passageWords = countWords(passage);
  const validPassage = passageWords >= PASSAGE_MIN_WORDS && passageWords <= PASSAGE_MAX_WORDS;
  const accepted: PlacementModelQuestion[] = [];
  const rejected: Record<string, number> = {};
  for (const raw of value.questions) {
    let reason = "invalid-shape";
    if (isRecord(raw)) {
      if (raw.level !== level) reason = "wrong-level";
      else if (raw.skill !== "grammar" && raw.skill !== "vocabulary" && raw.skill !== "reading") reason = "invalid-skill";
      else if (raw.skill === "reading" && (level !== "b1" || !validPassage)) reason = "invalid-passage";
      else {
        const checked = checkGeneratedQuestion(raw);
        if (!checked.ok) reason = checked.reason;
        else if (checked.value.gameType !== "multiple_choice") reason = "invalid-game-type";
        else if (accepted.some((item) => isRecord(item.question) && item.question.prompt === checked.value.prompt)) reason = "duplicate";
        else {
          accepted.push({ level, skill: raw.skill, question: { ...checked.value, ...(raw.skill === "reading" ? { passage } : {}) } });
          continue;
        }
      }
    }
    rejected[reason] = (rejected[reason] ?? 0) + 1;
  }
  console.info("[placement-ai] level_validation", { level, raw: value.questions.length, accepted: accepted.length, rejected });
  return accepted;
}

async function requestPlacementQuestions(): Promise<PlacementModelQuestion[]> {
  if (!env.geminiApiKey) {
    throw new HttpError(503, "Placement test is temporarily unavailable", "PLACEMENT_GENERATION_UNAVAILABLE");
  }
  const results = await Promise.all(placementLevels.map(async (level) => {
    let accepted: PlacementModelQuestion[] = [];
    for (let attempt = 1; attempt <= 2 && accepted.length < MIN_QUESTIONS_PER_LEVEL; attempt += 1) {
      try {
        const candidate = validateLevelOutput(await placementGenerator(buildPlacementPrompt(level), env.geminiApiKey!), level);
        for (const question of candidate) {
          if (!accepted.some((item) => isRecord(item.question) && isRecord(question.question) && item.question.prompt === question.question.prompt)) accepted.push(question);
        }
        accepted = accepted.slice(0, 4);
      } catch (error) {
        console.warn("[placement-ai] level_generation_failed", { level, attempt, reasonCode: error instanceof Error && "reasonCode" in error ? String(error.reasonCode) : "invalid_or_unavailable", errorName: error instanceof Error ? error.name : "unknown" });
        if (attempt < 2 && error instanceof Error && "reasonCode" in error && ["upstream_unavailable", "rate_limited"].includes(String(error.reasonCode))) {
          await new Promise((resolve) => setTimeout(resolve, 500));
        }
      }
    }
    console.info("[placement-ai] level_complete", { level, accepted: accepted.length, minimum: MIN_QUESTIONS_PER_LEVEL });
    return accepted;
  }));
  if (results.some((items) => items.length < MIN_QUESTIONS_PER_LEVEL)) {
    throw new HttpError(503, "AI could not create enough placement questions", "PLACEMENT_GENERATION_UNAVAILABLE");
  }
  const questions = results.flat();
  if (questions.filter((item) => item.skill === "reading").length !== 2) {
    throw new HttpError(503, "AI could not create enough placement questions", "PLACEMENT_GENERATION_UNAVAILABLE");
  }
  return questions;
}

export async function startPlacement(uid: string): Promise<{
  placementId: string;
  questions: Array<Omit<PlacementQuestion, "answer" | "explanation" | "explanationVi">>;
}> {
  consumePlacementStart(uid);
  const generated = await requestPlacementQuestions();
  const placementRef = db.collection("users").doc(uid).collection("placements").doc();
  const storedQuestions: PlacementQuestion[] = generated.map((item, index) => {
    if (!isRecord(item.question)) throw new Error("Validated placement question was not an object");
    return {
      questionId: `placement_${index + 1}`,
      level: item.level,
      skill: item.skill,
      prompt: String(item.question.prompt),
      options: item.question.options as string[],
      answer: String(item.question.answer),
      explanation: String(item.question.explanation),
      explanationVi: String(item.question.explanationVi),
      ...(item.skill === "reading" && typeof item.question.passage === "string" ? { passage: item.question.passage } : {}),
    };
  });
  const payload = {
    status: "in_progress",
    questions: storedQuestions,
    createdAt: FieldValue.serverTimestamp(),
  };
  const estimatedBytes = Buffer.byteLength(JSON.stringify({ ...payload, createdAt: new Date().toISOString() }));
  console.info("[placement] firestore_write_start", { uid, questionCount: storedQuestions.length, estimatedBytes });
  if (estimatedBytes > 900_000) {
    console.error("[placement] firestore_document_too_large", { uid, questionCount: storedQuestions.length, estimatedBytes });
    throw new HttpError(503, "Could not save placement test", "PLACEMENT_STORAGE_FAILED");
  }
  try {
    await placementRef.set(payload);
  } catch (error) {
    console.error("[placement] firestore_write_failed", { uid, questionCount: storedQuestions.length, estimatedBytes, reasonCode: classifyFirestoreError(error), firestoreCode: isRecord(error) && typeof error.code === "string" ? error.code : "unknown", errorName: error instanceof Error ? error.name : "unknown" });
    throw new HttpError(503, "Could not save placement test", "PLACEMENT_STORAGE_FAILED");
  }
  return {
    placementId: placementRef.id,
    questions: storedQuestions.map(({ answer: _answer, explanation: _explanation, explanationVi: _explanationVi, ...question }) => question),
  };
}

export function scorePlacementQuestions(
  questions: readonly PlacementQuestion[],
  answers: readonly PlacementAnswerInput[],
): Record<PlacementLevel, { correct: number; total: number; passed: boolean }> {
  const answerById = new Map(answers.map((answer) => [answer.questionId, answer.choice]));
  return Object.fromEntries(placementLevels.map((level) => {
    const items = questions.filter((question) => question.level === level);
    const correct = items.filter((question) => answerById.get(question.questionId) === question.answer).length;
    return [level, { correct, total: items.length, passed: items.length > 0 && correct / items.length >= LEVEL_CORRECT_THRESHOLD / 4 }];
  })) as Record<PlacementLevel, { correct: number; total: number; passed: boolean }>;
}

export function inferPlacementLevel(scores: readonly number[], totals: readonly number[] = [4, 4, 4, 4, 4]): PlacementLevel {
  let current: PlacementLevel = "a1";
  for (let index = 0; index < placementLevels.length; index += 1) {
    if ((scores[index] ?? 0) / (totals[index] || 1) < LEVEL_CORRECT_THRESHOLD / 4) break;
    current = placementLevels[index];
  }
  return current;
}

export async function submitPlacement(
  uid: string,
  placementId: string,
  answers: readonly PlacementAnswerInput[],
): Promise<{
  scores: Record<PlacementLevel, { correct: number; total: number; passed: boolean }>;
  currentLevel: PlacementLevel;
  review: Array<{ questionId: string; choice: string; correctAnswer: string; correct: boolean; explanationVi: string }>;
}> {
  const userRef = db.collection("users").doc(uid);
  const placementRef = userRef.collection("placements").doc(placementId);
  const result = await db.runTransaction(async (transaction) => {
    const [placementSnapshot, userSnapshot] = await Promise.all([
      transaction.get(placementRef),
      transaction.get(userRef),
    ]);
    if (!placementSnapshot.exists) throw new HttpError(404, "Placement test not found", "PLACEMENT_NOT_FOUND");
    const data = placementSnapshot.data() ?? {};
    if (!Array.isArray(data.questions) || data.questions.length < 15 || data.questions.length > 20) {
      throw new HttpError(409, "Placement test data is invalid", "PLACEMENT_INVALID_STATE");
    }
    const questions = data.questions as PlacementQuestion[];
    const questionById = new Map(questions.map((question) => [question.questionId, question]));
    if (answers.length !== questions.length || answers.some((answer) => {
      const question = questionById.get(answer.questionId);
      return !question || !question.options.includes(answer.choice);
    }) || new Set(answers.map((answer) => answer.questionId)).size !== questions.length) {
      throw new HttpError(400, "Answers must match all placement questions", "PLACEMENT_INVALID_ANSWERS");
    }
    const scores = scorePlacementQuestions(questions, answers);
    const currentLevel = inferPlacementLevel(
      placementLevels.map((level) => scores[level].correct),
      placementLevels.map((level) => scores[level].total),
    );
    const levelCounts = new Map<PlacementLevel, number>();
    questions.forEach((question) => levelCounts.set(question.level, (levelCounts.get(question.level) ?? 0) + 1));
    if (placementLevels.some((level) => (levelCounts.get(level) ?? 0) < MIN_QUESTIONS_PER_LEVEL)) {
      throw new HttpError(409, "Placement test data is incomplete", "PLACEMENT_INVALID_STATE");
    }
    const answerById = new Map(answers.map((answer) => [answer.questionId, answer.choice]));
    const review = questions.map((question) => {
      const choice = answerById.get(question.questionId)!;
      return {
        questionId: question.questionId,
        choice,
        correctAnswer: question.answer,
        correct: choice === question.answer,
        explanationVi: question.explanationVi,
      };
    });
    transaction.update(placementRef, {
      status: "done",
      scores,
      currentLevel,
      review,
      completedAt: FieldValue.serverTimestamp(),
    });
    const user = userSnapshot.data() ?? {};
    const onboarding = isRecord(user.onboarding) ? user.onboarding : {};
    transaction.set(userRef, {
      displayName: user.displayName ?? null,
      role: user.role ?? "user",
      consentData: user.consentData ?? false,
      consentAt: user.consentAt ?? null,
      createdAt: user.createdAt ?? FieldValue.serverTimestamp(),
      onboarding: {
        ...onboarding,
        completed: true,
        placementStatus: "done",
        currentLevel,
        completedAt: FieldValue.serverTimestamp(),
      },
    }, { merge: true });
    return { scores, currentLevel, review };
  });
  return result;
}
