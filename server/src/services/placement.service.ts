import { FieldValue } from "firebase-admin/firestore";
import { HttpError } from "../errors/http-error";
import { db } from "../firebase";
import { consumePlacementStart } from "./placement-rate-limit";
import { selectPlacementQuestions, type PlacementBankFile, type PlacementBankQuestion } from "./placement-bank";
import { placementLevels, type PlacementAnswerInput, type PlacementLevel } from "./placement-schema";

type PlacementSkill = "grammar" | "vocab" | "reading";
export interface PlacementQuestion {
  questionId: string; level: PlacementLevel; skill: PlacementSkill; tags: string[]; prompt: string;
  options: string[]; answer: string; explanationVi: string; passageId?: string; passage?: string;
}
const LEVEL_CORRECT_THRESHOLD = 3;
const MIN_QUESTIONS_PER_LEVEL = 4;
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function purposeTag(purpose: unknown): string {
  if (purpose === "study_abroad") return "study";
  return ["daily", "workplace", "travel", "exam"].includes(String(purpose)) ? String(purpose) : "general";
}
function shuffled<T>(items: readonly T[]): T[] {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const target = Math.floor(Math.random() * (index + 1));
    [result[index], result[target]] = [result[target], result[index]];
  }
  return result;
}
function toIso(value: unknown): string | null {
  if (value && typeof value === "object" && "toDate" in value && typeof value.toDate === "function") return (value.toDate() as Date).toISOString();
  return typeof value === "string" ? value : null;
}

export async function startPlacement(uid: string): Promise<{
  placementId: string;
  questions: Array<Omit<PlacementQuestion, "answer" | "explanationVi">>;
}> {
  consumePlacementStart(uid);
  const userRef = db.collection("users").doc(uid);
  const userSnapshot = await userRef.get();
  const onboarding = isRecord(userSnapshot.data()?.onboarding) ? userSnapshot.data()!.onboarding as Record<string, unknown> : {};
  const purpose = typeof onboarding.purpose === "string" ? onboarding.purpose : "daily";
  const targetLevel = typeof onboarding.targetLevel === "string" ? onboarding.targetLevel : "b1";
  const history = await userRef.collection("placements").get();
  const seen = new Set<string>();
  history.docs.forEach((document) => {
    const prior = document.data();
    if (Array.isArray(prior.questions)) prior.questions.forEach((question: unknown) => {
      if (isRecord(question) && typeof question.questionId === "string") seen.add(question.questionId);
    });
  });
  let bankSnapshot;
  try {
    bankSnapshot = await db.collection("placementBank").get();
  } catch {
    throw new HttpError(503, "Placement question bank is unavailable", "PLACEMENT_BANK_UNAVAILABLE");
  }
  const bankFiles: PlacementBankFile[] = placementLevels.map((level) => {
    const questions = bankSnapshot.docs.map((document) => ({ id: document.id, ...document.data() } as PlacementBankQuestion & { passage?: string }))
      .filter((question) => question.level === level);
    const passages = [...new Map(questions.filter((question) => question.passageId && question.passage).map((question) => [question.passageId!, { id: question.passageId!, level, text: question.passage! }])).values()];
    return { level, questions, passages };
  });
  const completeBank = bankFiles.every((file) => {
    const readings = new Set(file.questions.filter((question) => question.skill === "reading" && typeof question.passageId === "string" && typeof question.passage === "string").map((question) => question.passageId));
    return file.questions.some((question) => question.skill === "grammar") &&
      file.questions.some((question) => question.skill === "vocab") &&
      [...readings].some((passageId) => file.questions.filter((question) => question.skill === "reading" && question.passageId === passageId).length >= 2);
  });
  if (!completeBank) throw new HttpError(503, "Placement question bank is incomplete", "PLACEMENT_BANK_UNAVAILABLE");
  const selected = selectPlacementQuestions(bankFiles, purposeTag(purpose), seen);
  if (selected.length !== 20 || placementLevels.some((level) => selected.filter((question) => question.level === level).length !== 4)) {
    throw new HttpError(503, "Placement question bank is incomplete", "PLACEMENT_BANK_UNAVAILABLE");
  }
  const stored: PlacementQuestion[] = selected.map((question) => ({
    questionId: question.id, level: question.level, skill: question.skill, tags: question.tags,
    prompt: question.prompt, options: shuffled(question.options), answer: question.answer,
    explanationVi: question.explanationVi,
    ...(question.passageId && question.passage ? { passageId: question.passageId, passage: question.passage } : {}),
  }));
  const placementRef = userRef.collection("placements").doc();
  try {
    await placementRef.set({ placementId: placementRef.id, status: "in_progress", source: "bank", purpose, targetLevel, questions: stored, createdAt: FieldValue.serverTimestamp() });
  } catch {
    throw new HttpError(503, "Could not save placement test", "PLACEMENT_STORAGE_FAILED");
  }
  return { placementId: placementRef.id, questions: stored.map(({ answer: _answer, explanationVi: _explanationVi, ...question }) => question) };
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

export async function listPlacements(uid: string, limit = 20, cursor?: string): Promise<{ items: Array<Record<string, unknown>>; nextCursor: string | null }> {
  const collection = db.collection("users").doc(uid).collection("placements");
  let query = collection.orderBy("createdAt", "desc").limit(limit + 1);
  if (cursor) {
    const cursorSnapshot = await collection.doc(cursor).get();
    if (!cursorSnapshot.exists) throw new HttpError(400, "Invalid placement cursor", "PLACEMENT_INVALID_CURSOR");
    query = collection.orderBy("createdAt", "desc").startAfter(cursorSnapshot).limit(limit + 1);
  }
  const snapshot = await query.get();
  const docs = snapshot.docs.slice(0, limit);
  return {
    items: docs.map((document) => {
      const data = document.data();
      return { id: document.id, createdAt: toIso(data.createdAt), currentLevel: data.currentLevel ?? null, scores: data.scores ?? null, status: data.status };
    }),
    nextCursor: snapshot.docs.length > limit ? docs[docs.length - 1].id : null,
  };
}

export async function getPlacement(uid: string, placementId: string): Promise<Record<string, unknown>> {
  const snapshot = await db.collection("users").doc(uid).collection("placements").doc(placementId).get();
  if (!snapshot.exists) throw new HttpError(404, "Placement test not found", "PLACEMENT_NOT_FOUND");
  const data = snapshot.data()!;
  const questions = Array.isArray(data.questions) ? data.questions as PlacementQuestion[] : [];
  const answers = new Map<string, { choice: string; correct: boolean; correctAnswer: string; explanationVi: string }>();
  if (Array.isArray(data.review)) data.review.forEach((entry: unknown) => {
    if (isRecord(entry) && typeof entry.questionId === "string") answers.set(entry.questionId, entry as { choice: string; correct: boolean; correctAnswer: string; explanationVi: string });
  });
  return {
    id: snapshot.id, createdAt: toIso(data.createdAt), completedAt: toIso(data.completedAt),
    currentLevel: data.currentLevel ?? null, scores: data.scores ?? null,
    questions: questions.map((question) => {
      const answer = answers.get(question.questionId);
      const { answer: _privateAnswer, ...publicQuestion } = question;
      return { ...publicQuestion, ...(answer ? { userAnswer: answer.choice, correctAnswer: answer.correctAnswer, correct: answer.correct, explanationVi: answer.explanationVi } : {}) };
    }),
  };
}
