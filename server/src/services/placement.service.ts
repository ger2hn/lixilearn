import { FieldValue } from "firebase-admin/firestore";
import { HttpError } from "../errors/http-error";
import { db } from "../firebase";
import { env } from "../config/env";
import { generatePlacementJson } from "./gemini.service";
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

interface PlacementModelOutput {
  passage: string;
  questions: PlacementModelQuestion[];
}

const LEVEL_CORRECT_THRESHOLD = 3;
const PASSAGE_MIN_WORDS = 40;
const PASSAGE_MAX_WORDS = 120;
type PlacementGenerator = (prompt: string, apiKey: string) => Promise<unknown>;
let placementGenerator: PlacementGenerator = generatePlacementJson;

export function setPlacementGeneratorForTests(generator?: PlacementGenerator): void {
  placementGenerator = generator ?? generatePlacementJson;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isPlacementLevel(value: unknown): value is PlacementLevel {
  return placementLevels.includes(value as PlacementLevel);
}

function parsePlacementOutput(value: unknown): PlacementModelOutput {
  if (!isRecord(value) || typeof value.passage !== "string" || !Array.isArray(value.questions)) {
    throw new Error("invalid-shape");
  }
  const passage = value.passage.trim();
  const passageWords = countWords(passage);
  if (passageWords < PASSAGE_MIN_WORDS || passageWords > PASSAGE_MAX_WORDS) {
    throw new Error("invalid-passage");
  }
  if (value.questions.length !== 20) throw new Error("invalid-count");

  const questions = value.questions.map((raw): PlacementModelQuestion => {
    if (!isRecord(raw) || !isPlacementLevel(raw.level)) throw new Error("invalid-level");
    if (raw.skill !== "grammar" && raw.skill !== "vocabulary" && raw.skill !== "reading") {
      throw new Error("invalid-skill");
    }
    const checked = checkGeneratedQuestion(raw);
    if (!checked.ok || checked.value.gameType !== "multiple_choice") {
      throw new Error(`invalid-question:${checked.ok ? "game-type" : checked.reason}`);
    }
    return {
      level: raw.level,
      skill: raw.skill,
      question: {
        ...checked.value,
        ...(raw.skill === "reading" ? { passage } : {}),
      },
    };
  });

  const perLevel = new Map<PlacementLevel, number>();
  const perSkill = new Map<PlacementSkill, number>();
  for (const question of questions) {
    perLevel.set(question.level, (perLevel.get(question.level) ?? 0) + 1);
    perSkill.set(question.skill, (perSkill.get(question.skill) ?? 0) + 1);
  }
  if (placementLevels.some((level) => perLevel.get(level) !== 4)) throw new Error("invalid-level-count");
  if (perSkill.get("grammar") !== 9 || perSkill.get("vocabulary") !== 9 || perSkill.get("reading") !== 2) {
    throw new Error("invalid-skill-count");
  }
  if (questions.filter((question) => question.skill === "reading" && question.level === "b1").length !== 2) {
    throw new Error("invalid-reading-level");
  }
  return { passage, questions };
}

function buildPlacementPrompt(): string {
  return [
    "Create exactly 20 original English placement multiple-choice questions in JSON:",
    '{"passage":"one short English passage","questions":[{"level":"a1|a2|b1|b2|c1","skill":"grammar|vocabulary|reading","gameType":"multiple_choice","prompt":"...","options":["...","...","...","..."],"answer":"one option","explanation":"...","explanationVi":"..."}]}',
    "Use exactly four questions at each level: a1, a2, b1, b2, c1.",
    "Across the test use exactly 9 grammar, 9 vocabulary, and 2 reading questions.",
    "Both reading questions must be level b1 and refer to the single passage. The other 18 questions must be grammar or vocabulary.",
    "Every question has four unique options and exactly one answer that is one of those options. Do not reveal the answer in the prompt.",
    "All explanations must include a concise Vietnamese explanation in explanationVi. Do not add any fields beyond the requested shape.",
  ].join("\n");
}

async function requestPlacementQuestions(): Promise<PlacementModelOutput> {
  if (!env.geminiApiKey) {
    throw new HttpError(503, "Placement test is temporarily unavailable", "PLACEMENT_GENERATION_UNAVAILABLE");
  }
  try {
    return parsePlacementOutput(await placementGenerator(buildPlacementPrompt(), env.geminiApiKey));
  } catch {
    throw new HttpError(503, "Placement test is temporarily unavailable", "PLACEMENT_GENERATION_UNAVAILABLE");
  }
}

export async function startPlacement(uid: string): Promise<{
  placementId: string;
  questions: Array<Omit<PlacementQuestion, "answer" | "explanation" | "explanationVi">>;
}> {
  consumePlacementStart(uid);
  const generated = await requestPlacementQuestions();
  const placementRef = db.collection("users").doc(uid).collection("placements").doc();
  const storedQuestions: PlacementQuestion[] = generated.questions.map((item, index) => {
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
      ...(item.skill === "reading" ? { passage: generated.passage } : {}),
    };
  });
  await placementRef.set({
    status: "in_progress",
    questions: storedQuestions,
    createdAt: FieldValue.serverTimestamp(),
  });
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
    return [level, { correct, total: items.length, passed: correct >= LEVEL_CORRECT_THRESHOLD }];
  })) as Record<PlacementLevel, { correct: number; total: number; passed: boolean }>;
}

export function inferPlacementLevel(scores: readonly number[]): PlacementLevel {
  let current: PlacementLevel = "a1";
  for (let index = 0; index < placementLevels.length; index += 1) {
    if ((scores[index] ?? 0) < LEVEL_CORRECT_THRESHOLD) break;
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
    if (!Array.isArray(data.questions) || data.questions.length !== 20) {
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
    const currentLevel = inferPlacementLevel(placementLevels.map((level) => scores[level].correct));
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
