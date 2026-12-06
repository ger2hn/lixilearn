import {
  Timestamp,
  type DocumentData,
  type DocumentSnapshot,
} from "firebase-admin/firestore";
import { calculateNextSrs } from "./srs";
import {
  buildAttemptHistoryFields,
  type PreviousAttempt,
  type PreviousSrsState,
} from "./attempt-features";
import { HttpError } from "../errors/http-error";
import { db } from "../firebase";

export interface ReviewSubmission {
  wordId: string;
  quality: number;
  responseTimeMs: number;
  tzOffsetMinutes: number;
}

export interface AttemptSubmission {
  skill: string;
  gameType: string;
  itemType: "question" | "word";
  itemId: string;
  correct: boolean;
  responseTimeMs: number;
  tzOffsetMinutes: number;
  topic?: string;
  level?: string | number;
}

export interface AttemptResult {
  attemptId: string;
  progress?: Record<string, unknown>;
}

const INITIAL_SRS = { ease: 2.5, intervalDays: 0, repetitions: 0 };

function readProgressNumber(
  progress: DocumentData | undefined,
  key: string,
  fallback: number,
): number {
  const value = progress?.[key];
  if (value === undefined) {
    return fallback;
  }
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new Error(`Invalid ${key} value in progress document`);
  }
  return value;
}

function readProgressDate(
  progress: DocumentData | undefined,
): Timestamp | Date | null {
  const dueAt = progress?.dueAt;
  if (dueAt === undefined || dueAt === null) {
    return null;
  }
  if (dueAt instanceof Timestamp || dueAt instanceof Date) {
    return dueAt;
  }
  throw new Error("Invalid dueAt value in progress document");
}

function readPreviousAttempt(
  snapshot: DocumentSnapshot,
): PreviousAttempt {
  const attempt = snapshot.data();
  if (
    !attempt ||
    typeof attempt.itemId !== "string" ||
    typeof attempt.correct !== "boolean" ||
    !(attempt.at instanceof Timestamp)
  ) {
    throw new Error(`Invalid historical attempt document: ${snapshot.id}`);
  }
  return {
    itemId: attempt.itemId,
    correct: attempt.correct,
    at: attempt.at,
  };
}

function readPreviousSrs(
  progress: DocumentData | undefined,
): PreviousSrsState | undefined {
  if (!progress) {
    return undefined;
  }
  const ease = readProgressNumber(progress, "ease", INITIAL_SRS.ease);
  const intervalDays = readProgressNumber(
    progress,
    "intervalDays",
    INITIAL_SRS.intervalDays,
  );
  if (ease < 1.3 || intervalDays < 0) {
    throw new Error("Invalid SRS values in progress document");
  }
  return { ease, intervalDays, dueAt: readProgressDate(progress) };
}

function readProgressCount(
  progress: DocumentData | undefined,
  key: "seenCount" | "correctCount",
): number {
  const value = readProgressNumber(progress, key, 0);
  if (!Number.isInteger(value) || value < 0) {
    throw new Error(`Invalid ${key} value in progress document`);
  }
  return value;
}

function readQuestionMetadata(
  data: DocumentData,
  supplied: AttemptSubmission,
): {
  skill: string;
  gameType: string;
  topic: string | null;
  level: string | number | null;
} {
  const skill = data.skill;
  const gameType = data.gameType;
  if (typeof skill !== "string" || typeof gameType !== "string") {
    throw new Error("Question is missing required skill or gameType metadata");
  }
  if (skill !== supplied.skill || gameType !== supplied.gameType) {
    throw new Error("Attempt skill or gameType does not match the question");
  }

  const topic = data.topic;
  const level = data.level;
  if (
    (topic !== undefined && topic !== null && typeof topic !== "string") ||
    (level !== undefined &&
      level !== null &&
      typeof level !== "string" &&
      typeof level !== "number")
  ) {
    throw new Error("Question has invalid attempt metadata");
  }

  return {
    skill,
    gameType,
    topic: typeof topic === "string" ? topic : null,
    level: typeof level === "string" || typeof level === "number" ? level : null,
  };
}

export async function submitReview(
  uid: string,
  submission: ReviewSubmission,
  now = new Date(),
): Promise<AttemptResult> {
  const userRef = db.collection("users").doc(uid);
  const attemptsRef = userRef.collection("attempts");
  const progressRef = userRef.collection("progress").doc(submission.wordId);
  const attemptRef = attemptsRef.doc();
  const at = Timestamp.fromDate(now);

  await db.runTransaction(async (transaction) => {
    const [historySnapshot, progressSnapshot] = await Promise.all([
      transaction.get(attemptsRef),
      transaction.get(progressRef),
    ]);
    const progress = progressSnapshot.data();
    const previousAttempts = historySnapshot.docs.map(readPreviousAttempt);
    const previousSrs = readPreviousSrs(progress);
    const historyFields = buildAttemptHistoryFields(
      previousAttempts,
      submission.wordId,
      previousSrs,
      now,
      submission.tzOffsetMinutes,
    );
    const srs = calculateNextSrs(
      {
        ease: readProgressNumber(progress, "ease", INITIAL_SRS.ease),
        intervalDays: readProgressNumber(
          progress,
          "intervalDays",
          INITIAL_SRS.intervalDays,
        ),
        repetitions: readProgressNumber(
          progress,
          "repetitions",
          INITIAL_SRS.repetitions,
        ),
      },
      submission.quality,
      now,
    );
    const correct = submission.quality >= 3;
    const nextProgress = {
      ease: srs.ease,
      intervalDays: srs.intervalDays,
      repetitions: srs.repetitions,
      dueAt: Timestamp.fromDate(srs.dueAt),
      lastReviewedAt: at,
      seenCount: readProgressCount(progress, "seenCount") + 1,
      correctCount: readProgressCount(progress, "correctCount") + Number(correct),
      bookmarked: progress?.bookmarked === true,
      status: progress?.status ?? "learning",
    };

    transaction.set(progressRef, nextProgress);
    transaction.create(attemptRef, {
      skill: "vocabulary",
      gameType: "flashcard",
      itemId: submission.wordId,
      itemType: "word",
      topic: null,
      level: null,
      correct,
      score: Number(correct),
      quality: submission.quality,
      responseTimeMs: submission.responseTimeMs,
      at,
      ...historyFields,
    });
  });

  return { attemptId: attemptRef.id };
}

export async function submitAttempt(
  uid: string,
  submission: AttemptSubmission,
  now = new Date(),
): Promise<AttemptResult> {
  const userRef = db.collection("users").doc(uid);
  const attemptsRef = userRef.collection("attempts");
  const attemptRef = attemptsRef.doc();
  const questionRef = db.collection("questions").doc(submission.itemId);
  const generatedRef = db.collection("generatedQuestions").doc(submission.itemId);
  const at = Timestamp.fromDate(now);

  await db.runTransaction(async (transaction) => {
    const [historySnapshot, questionSnapshot, generatedSnapshot] =
      await Promise.all([
        transaction.get(attemptsRef),
        submission.itemType === "question"
          ? transaction.get(questionRef)
          : Promise.resolve(null),
        submission.itemType === "question"
          ? transaction.get(generatedRef)
          : Promise.resolve(null),
      ]);
    const curatedExists = questionSnapshot?.exists === true;
    const generatedExists = generatedSnapshot?.exists === true;
    if (submission.itemType === "question" && !curatedExists && !generatedExists) {
      throw new HttpError(404, "Question not found");
    }

    const storedSnapshot = curatedExists ? questionSnapshot : generatedSnapshot;
    const itemSource =
      submission.itemType === "question"
        ? curatedExists
          ? "curated"
          : "ai"
        : undefined;
    const storedMetadata =
      storedSnapshot?.exists
        ? readQuestionMetadata(storedSnapshot.data()!, submission)
        : null;
    const metadata = {
      skill: storedMetadata?.skill ?? submission.skill,
      gameType: storedMetadata?.gameType ?? submission.gameType,
      topic: submission.topic ?? storedMetadata?.topic ?? null,
      level: submission.level ?? storedMetadata?.level ?? null,
    };
    if (submission.gameType === "flashcard") {
      throw new Error("Flashcard attempts must use POST /api/review/submit");
    }

    const progressRef =
      submission.itemType === "word"
        ? userRef.collection("progress").doc(submission.itemId)
        : null;
    const progressSnapshot = progressRef
      ? await transaction.get(progressRef)
      : null;
    const progress = progressSnapshot?.data();
    const previousAttempts = historySnapshot.docs.map(readPreviousAttempt);
    const previousSrs = readPreviousSrs(progress);
    const historyFields = buildAttemptHistoryFields(
      previousAttempts,
      submission.itemId,
      previousSrs,
      now,
      submission.tzOffsetMinutes,
    );
    const quality = submission.correct ? 4 : 1;
    let nextProgress: Record<string, unknown> | undefined;

    if (progressRef) {
      const srs = calculateNextSrs(
        {
          ease: readProgressNumber(progress, "ease", INITIAL_SRS.ease),
          intervalDays: readProgressNumber(
            progress,
            "intervalDays",
            INITIAL_SRS.intervalDays,
          ),
          repetitions: readProgressNumber(
            progress,
            "repetitions",
            INITIAL_SRS.repetitions,
          ),
        },
        quality,
        now,
      );
      nextProgress = {
        ease: srs.ease,
        intervalDays: srs.intervalDays,
        repetitions: srs.repetitions,
        dueAt: Timestamp.fromDate(srs.dueAt),
        lastReviewedAt: at,
        seenCount: readProgressCount(progress, "seenCount") + 1,
        correctCount:
          readProgressCount(progress, "correctCount") +
          Number(submission.correct),
        bookmarked: progress?.bookmarked === true,
        status: progress?.status ?? "learning",
      };
      transaction.set(progressRef, nextProgress);
    }

    transaction.create(attemptRef, {
      skill: metadata.skill,
      gameType: metadata.gameType,
      itemId: submission.itemId,
      itemType: submission.itemType,
      topic: metadata.topic,
      level: metadata.level,
      correct: submission.correct,
      score: Number(submission.correct),
      quality,
      responseTimeMs: submission.responseTimeMs,
      at,
      ...(itemSource ? { itemSource } : {}),
      ...historyFields,
    });
  });

  return { attemptId: attemptRef.id };
}

export async function getDueReviews(
  uid: string,
  limit: number,
  now = new Date(),
): Promise<Record<string, unknown>[]> {
  const snapshot = await db
    .collection("users")
    .doc(uid)
    .collection("progress")
    .where("dueAt", "<=", Timestamp.fromDate(now))
    .orderBy("dueAt")
    .limit(limit)
    .get();

  return snapshot.docs.map((document) => ({
    ...document.data(),
    wordId: document.id,
  }));
}

export async function getWordProgress(
  uid: string,
): Promise<Record<string, unknown>[]> {
  const snapshot = await db
    .collection("users")
    .doc(uid)
    .collection("progress")
    .get();

  return snapshot.docs.map((document) => ({
    ...document.data(),
    wordId: document.id,
  }));
}

export async function updateBookmark(
  uid: string,
  wordId: string,
  bookmarked: boolean,
): Promise<void> {
  const progressRef = db
    .collection("users")
    .doc(uid)
    .collection("progress")
    .doc(wordId);

  await db.runTransaction(async (transaction) => {
    const snapshot = await transaction.get(progressRef);
    if (snapshot.exists) {
      transaction.update(progressRef, { bookmarked });
      return;
    }

    transaction.set(progressRef, {
      ease: INITIAL_SRS.ease,
      intervalDays: INITIAL_SRS.intervalDays,
      repetitions: INITIAL_SRS.repetitions,
      dueAt: null,
      lastReviewedAt: null,
      seenCount: 0,
      correctCount: 0,
      bookmarked,
      status: "new",
    });
  });
}
