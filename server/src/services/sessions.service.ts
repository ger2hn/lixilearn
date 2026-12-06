import {
  Timestamp,
  type DocumentData,
  type QueryDocumentSnapshot,
} from "firebase-admin/firestore";
import { HttpError } from "../errors/http-error";
import { db } from "../firebase";
import type {
  CreateSessionInput,
  SessionQuestion,
  UpdateSessionResultInput,
} from "./session-schema";

export interface SessionSummary {
  id: string;
  source: "vocab" | "grammar" | "ai";
  mode: "practice" | "ai";
  gameTypes: string[];
  topic?: string;
  lessonId?: string;
  level?: string | number;
  title: string;
  createdAt: string;
  completedAt: string;
  updatedAt: string;
  attemptCount: number;
  correctCount: number;
  total: number;
}

export interface SessionDetail extends SessionSummary {
  questions: SessionQuestion[];
}

interface SessionStored extends DocumentData {
  source: SessionSummary["source"];
  mode: SessionSummary["mode"];
  gameTypes: string[];
  topic?: string;
  lessonId?: string;
  level?: string | number;
  title: string;
  createdAt: Timestamp;
  completedAt: Timestamp;
  updatedAt: Timestamp;
  attemptCount: number;
  correctCount: number;
  total: number;
  questions: SessionQuestion[];
}

const sessionsFor = (uid: string) =>
  db.collection("users").doc(uid).collection("sessions");

function toIso(value: unknown): string {
  return value instanceof Timestamp ? value.toDate().toISOString() : "";
}

function toDetail(id: string, data: SessionStored): SessionDetail {
  return {
    id,
    source: data.source,
    mode: data.mode,
    gameTypes: data.gameTypes,
    ...(data.topic ? { topic: data.topic } : {}),
    ...(data.lessonId ? { lessonId: data.lessonId } : {}),
    ...(data.level !== undefined ? { level: data.level } : {}),
    title: data.title,
    createdAt: toIso(data.createdAt),
    completedAt: toIso(data.completedAt),
    updatedAt: toIso(data.updatedAt),
    attemptCount: data.attemptCount,
    correctCount: data.correctCount,
    total: data.total,
    questions: data.questions,
  };
}

function toSummary(document: QueryDocumentSnapshot): SessionSummary {
  const { questions: _questions, ...summary } = toDetail(
    document.id,
    document.data() as SessionStored,
  );
  return summary;
}

export async function createSession(
  uid: string,
  input: CreateSessionInput,
): Promise<SessionDetail> {
  const collection = sessionsFor(uid);
  const reference = input.sessionId
    ? collection.doc(input.sessionId)
    : collection.doc();
  const now = Timestamp.now();
  const correctCount = input.questions.filter((question) => question.correct).length;
  const stored: Omit<SessionStored, "id"> = {
    source: input.source,
    mode: input.mode,
    gameTypes: input.gameTypes,
    ...(input.topic ? { topic: input.topic } : {}),
    ...(input.lessonId ? { lessonId: input.lessonId } : {}),
    ...(input.level !== undefined ? { level: input.level } : {}),
    title: input.title,
    createdAt: now,
    completedAt: now,
    updatedAt: now,
    attemptCount: input.questions.length,
    correctCount,
    total: input.questions.length,
    questions: input.questions,
  };

  return db.runTransaction(async (transaction) => {
    const existing = await transaction.get(reference);
    if (existing.exists) {
      return toDetail(existing.id, existing.data() as SessionStored);
    }
    transaction.create(reference, stored);
    return toDetail(reference.id, stored as SessionStored);
  });
}

export async function listSessions(
  uid: string,
  limit: number,
  cursor?: string,
): Promise<{ items: SessionSummary[]; nextCursor: string | null }> {
  const collection = sessionsFor(uid);
  let query = collection.orderBy("createdAt", "desc").limit(limit + 1);
  if (cursor) {
    const cursorDocument = await collection.doc(cursor).get();
    if (!cursorDocument.exists || !(cursorDocument.get("createdAt") instanceof Timestamp)) {
      throw new HttpError(400, "Invalid session cursor");
    }
    query = query.startAfter(cursorDocument);
  }
  const snapshot = await query.get();
  const hasMore = snapshot.docs.length > limit;
  const page = hasMore ? snapshot.docs.slice(0, limit) : snapshot.docs;
  return {
    items: page.map(toSummary),
    nextCursor: hasMore ? page.at(-1)?.id ?? null : null,
  };
}

export async function getSession(uid: string, sessionId: string): Promise<SessionDetail> {
  const snapshot = await sessionsFor(uid).doc(sessionId).get();
  if (!snapshot.exists) {
    throw new HttpError(404, "Session not found");
  }
  return toDetail(snapshot.id, snapshot.data() as SessionStored);
}

export async function updateSessionResult(
  uid: string,
  sessionId: string,
  input: UpdateSessionResultInput,
): Promise<SessionDetail> {
  const reference = sessionsFor(uid).doc(sessionId);
  return db.runTransaction(async (transaction) => {
    const snapshot = await transaction.get(reference);
    if (!snapshot.exists) {
      throw new HttpError(404, "Session not found");
    }
    const data = snapshot.data() as SessionStored;
    if (
      input.answers.length !== data.questions.length ||
      input.answers.some((answer, index) => {
        const question = data.questions[index];
        const itemId = question.itemType === "word" ? question.wordId : question.questionId;
        return answer.itemId !== itemId;
      })
    ) {
      throw new HttpError(400, "Session answers do not match the saved set");
    }
    const questions = data.questions.map((question, index) => ({
      ...question,
      userAnswer: input.answers[index].userAnswer,
      correct: input.answers[index].correct,
    }));
    const now = Timestamp.now();
    const correctCount = questions.filter((question) => question.correct).length;
    transaction.update(reference, {
      questions,
      attemptCount: questions.length,
      correctCount,
      total: questions.length,
      completedAt: now,
      updatedAt: now,
    });
    return toDetail(snapshot.id, {
      ...data,
      questions,
      attemptCount: questions.length,
      correctCount,
      total: questions.length,
      completedAt: now,
      updatedAt: now,
    });
  });
}

export async function deleteSession(uid: string, sessionId: string): Promise<void> {
  const reference = sessionsFor(uid).doc(sessionId);
  const snapshot = await reference.get();
  if (!snapshot.exists) {
    throw new HttpError(404, "Session not found");
  }
  await reference.delete();
}
