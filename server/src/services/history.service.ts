import {
  Timestamp,
  type DocumentData,
  type QueryDocumentSnapshot,
} from "firebase-admin/firestore";
import { HttpError } from "../errors/http-error";
import { db } from "../firebase";

const SUMMARY_LIMIT = 50;

export interface HistoryItem {
  attemptId: string;
  itemType: string;
  itemId: string;
  gameType: string;
  skill: string;
  topic: string | null;
  correct: boolean;
  responseTimeMs: number;
  createdAt: string;
  itemSource?: "curated" | "ai";
  wordId?: string;
  prompt?: string;
  promptVi?: string;
}

export interface HistoryResult {
  items: HistoryItem[];
  summary: {
    attemptCount: number;
    correctCount: number;
    correctRate: number;
    byDay: Array<{
      date: string;
      attemptCount: number;
      correctCount: number;
    }>;
  };
  nextCursor: string | null;
}

function textFields(
  data: DocumentData | undefined,
): { prompt?: string; promptVi?: string } {
  if (!data) {
    return {};
  }
  const prompt = typeof data.prompt === "string" ? data.prompt : undefined;
  const promptVi = typeof data.promptVi === "string" ? data.promptVi : undefined;
  return {
    ...(prompt ? { prompt } : {}),
    ...(promptVi ? { promptVi } : {}),
  };
}

function readAttempt(
  document: QueryDocumentSnapshot,
): Omit<HistoryItem, "prompt" | "promptVi" | "wordId"> | undefined {
  const data = document.data();
  if (
    typeof data.itemType !== "string" ||
    typeof data.itemId !== "string" ||
    typeof data.gameType !== "string" ||
    typeof data.skill !== "string" ||
    typeof data.correct !== "boolean" ||
    typeof data.responseTimeMs !== "number" ||
    !(data.at instanceof Timestamp)
  ) {
    return undefined;
  }
  const itemSource =
    data.itemSource === "curated" || data.itemSource === "ai"
      ? data.itemSource
      : undefined;
  return {
    attemptId: document.id,
    itemType: data.itemType,
    itemId: data.itemId,
    gameType: data.gameType,
    skill: data.skill,
    topic: typeof data.topic === "string" ? data.topic : null,
    correct: data.correct,
    responseTimeMs: data.responseTimeMs,
    createdAt: data.at.toDate().toISOString(),
    ...(itemSource ? { itemSource } : {}),
  };
}

function summarize(documents: QueryDocumentSnapshot[]): HistoryResult["summary"] {
  const byDay = new Map<string, { attemptCount: number; correctCount: number }>();
  let attemptCount = 0;
  let correctCount = 0;
  for (const document of documents) {
    const attempt = readAttempt(document);
    if (!attempt) {
      continue;
    }
    attemptCount += 1;
    correctCount += Number(attempt.correct);
    const date = attempt.createdAt.slice(0, 10);
    const current = byDay.get(date) ?? { attemptCount: 0, correctCount: 0 };
    current.attemptCount += 1;
    current.correctCount += Number(attempt.correct);
    byDay.set(date, current);
  }
  return {
    attemptCount,
    correctCount,
    correctRate: attemptCount === 0 ? 0 : correctCount / attemptCount,
    byDay: [...byDay.entries()]
      .sort(([left], [right]) => right.localeCompare(left))
      .map(([date, counts]) => ({ date, ...counts })),
  };
}

export async function getAttemptHistory(
  uid: string,
  limit: number,
  cursor?: string,
): Promise<HistoryResult> {
  const attempts = db.collection("users").doc(uid).collection("attempts");
  let pageQuery = attempts.orderBy("at", "desc").limit(limit + 1);
  if (cursor) {
    const cursorSnapshot = await attempts.doc(cursor).get();
    if (!cursorSnapshot.exists || !(cursorSnapshot.get("at") instanceof Timestamp)) {
      throw new HttpError(400, "Invalid history cursor");
    }
    pageQuery = pageQuery.startAfter(cursorSnapshot);
  }

  const [pageSnapshot, summarySnapshot] = await Promise.all([
    pageQuery.get(),
    attempts.orderBy("at", "desc").limit(SUMMARY_LIMIT).get(),
  ]);
  const hasMore = pageSnapshot.docs.length > limit;
  const pageDocs = hasMore ? pageSnapshot.docs.slice(0, limit) : pageSnapshot.docs;
  const questionIds = [
    ...new Set(
      pageDocs
        .filter((document) => document.get("itemType") === "question")
        .map((document) => String(document.get("itemId"))),
    ),
  ];
  const [curatedSnapshots, generatedSnapshots] = await Promise.all([
    questionIds.length === 0
      ? Promise.resolve([])
      : db.getAll(
          ...questionIds.map((id) => db.collection("questions").doc(id)),
        ),
    questionIds.length === 0
      ? Promise.resolve([])
      : db.getAll(
          ...questionIds.map((id) => db.collection("generatedQuestions").doc(id)),
        ),
  ]);
  const curatedById = new Map(
    curatedSnapshots.map((snapshot) => [snapshot.id, snapshot.data()]),
  );
  const generatedById = new Map(
    generatedSnapshots.map((snapshot) => [snapshot.id, snapshot.data()]),
  );

  const items: HistoryItem[] = pageDocs.flatMap((document): HistoryItem[] => {
    const attempt = readAttempt(document);
    if (!attempt) {
      return [];
    }
    if (attempt.itemType === "word") {
      return [{ ...attempt, wordId: attempt.itemId }];
    }
    const preferred =
      attempt.itemSource === "ai"
        ? generatedById.get(attempt.itemId)
        : curatedById.get(attempt.itemId);
    const alternate =
      attempt.itemSource === "ai"
        ? curatedById.get(attempt.itemId)
        : generatedById.get(attempt.itemId);
    return [
      {
        ...attempt,
        ...textFields(preferred ?? alternate),
      },
    ];
  });

  const last = pageDocs.at(-1);
  return {
    items,
    summary: summarize(summarySnapshot.docs),
    nextCursor: hasMore && last ? last.id : null,
  };
}
