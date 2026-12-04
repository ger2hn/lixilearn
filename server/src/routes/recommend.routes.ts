import { Router } from "express";
import { Timestamp } from "firebase-admin/firestore";
import { db } from "../firebase";
import { requireAuth } from "../middleware/auth.middleware";
import { getDueReviews } from "../services/attempts.service";
import {
  predictLearningItems,
  type MlPredictionInput,
  type MlPredictionResult,
} from "../services/ml.service";

export const recommendRouter = Router();

function progressCount(value: unknown): number {
  return typeof value === "number" && Number.isInteger(value)
    ? Math.max(0, value)
    : 0;
}

function timestampMillis(value: unknown, field: string): number {
  if (value instanceof Timestamp) {
    return value.toMillis();
  }
  if (value instanceof Date && Number.isFinite(value.getTime())) {
    return value.getTime();
  }
  throw new Error(`Invalid ${field} value in review progress`);
}

function toMlInput(
  progress: Record<string, unknown> & { wordId: string },
  now: Date,
): MlPredictionInput {
  const seenCount = progressCount(progress.seenCount);
  const correctCount = Math.min(
    seenCount,
    progressCount(progress.correctCount),
  );
  const lastReviewedAt = progress.lastReviewedAt;

  return {
    itemId: progress.wordId,
    deltaSeconds:
      lastReviewedAt === undefined || lastReviewedAt === null
        ? null
        : Math.max(
            0,
            (now.getTime() -
              timestampMillis(lastReviewedAt, "lastReviewedAt")) /
              1000,
          ),
    itemSeenBefore: seenCount,
    itemCorrectBefore: correctCount,
  };
}

function savePredictions(uid: string, result: MlPredictionResult): void {
  if (result.predictions.length === 0) {
    return;
  }

  const batch = db.batch();
  const predictionsRef = db
    .collection("users")
    .doc(uid)
    .collection("predictions");
  const at = Timestamp.now();

  for (const prediction of result.predictions) {
    batch.set(predictionsRef.doc(), {
      itemId: prediction.itemId,
      probability: prediction.probability,
      modelVersion: result.modelVersion,
      at,
    });
  }

  void batch.commit().catch((error: unknown) => {
    console.error("Failed to save ML predictions to Firestore", error);
  });
}

recommendRouter.get("/", requireAuth, async (request, response, next) => {
  try {
    const due = await getDueReviews(request.authUser!.uid, 20);
    if (due.length === 0) {
      response.status(200).json([]);
      return;
    }

    const now = new Date();
    const inputs = due.map((progress) => {
      if (typeof progress.wordId !== "string") {
        throw new Error("Due review is missing a wordId");
      }
      return toMlInput({ ...progress, wordId: progress.wordId }, now);
    });
    const result = await predictLearningItems(inputs);

    if (!result) {
      response.status(200).json(
        due.map(({ wordId, ...progress }) => ({
          ...progress,
          itemId: wordId,
          probability: null,
        })),
      );
      return;
    }

    const probabilities = new Map(
      result.predictions.map(({ itemId, probability }) => [
        itemId,
        probability,
      ]),
    );
    const ranked = due.map(({ wordId, ...progress }, index) => {
      const probability = probabilities.get(String(wordId));
      if (probability === undefined) {
        throw new Error(
          `ML response is missing prediction for ${String(wordId)}`,
        );
      }
      return {
        item: {
          ...progress,
          itemId: wordId,
          probability,
        },
        probability,
        dueAtMillis: timestampMillis(progress.dueAt, "dueAt"),
        index,
      };
    });

    ranked.sort(
      (left, right) =>
        left.probability - right.probability ||
        left.dueAtMillis - right.dueAtMillis ||
        left.index - right.index,
    );

    savePredictions(request.authUser!.uid, result);
    response.status(200).json(ranked.map(({ item }) => item));
  } catch (error) {
    next(error);
  }
});
