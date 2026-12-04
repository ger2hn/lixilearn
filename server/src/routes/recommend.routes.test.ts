import express from "express";
import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Timestamp } from "firebase-admin/firestore";
import { auth } from "../firebase";
import { getDueReviews } from "../services/attempts.service";
import {
  predictLearningItems,
  type MlPredictionInput,
} from "../services/ml.service";
import { recommendRouter } from "./recommend.routes";

const firestoreMocks = vi.hoisted(() => {
  const set = vi.fn();
  const commit = vi.fn();
  const predictionDoc = vi.fn(() => ({ id: "prediction-ref" }));
  const predictions = { doc: predictionDoc };
  const userDocument = { collection: vi.fn(() => predictions) };
  const users = { doc: vi.fn(() => userDocument) };

  return {
    db: {
      collection: vi.fn(() => users),
      batch: vi.fn(() => ({ set, commit })),
    },
    set,
    commit,
    predictionDoc,
  };
});

vi.mock("../firebase", () => ({
  auth: { verifyIdToken: vi.fn() },
  db: firestoreMocks.db,
}));

vi.mock("../services/attempts.service", () => ({
  getDueReviews: vi.fn(),
}));

vi.mock("../services/ml.service", () => ({
  predictLearningItems: vi.fn(),
}));

const verifyIdToken = vi.mocked(auth.verifyIdToken);
const getDueReviewsMock = vi.mocked(getDueReviews);
const predictLearningItemsMock = vi.mocked(predictLearningItems);

const app = express();
app.use(express.json());
app.use("/api/recommend", recommendRouter);

function decodedToken(uid: string): Awaited<ReturnType<typeof auth.verifyIdToken>> {
  return {
    aud: "demo-lixilearn",
    auth_time: 1,
    exp: 3600,
    firebase: { identities: {}, sign_in_provider: "custom" },
    iat: 1,
    iss: "https://securetoken.google.com/demo-lixilearn",
    sub: uid,
    uid,
  };
}

function dueItem(
  wordId: string,
  dueSecondsAgo: number,
  overrides: Record<string, unknown> = {},
): Record<string, unknown> {
  const now = Date.now();
  return {
    wordId,
    dueAt: new Date(now - dueSecondsAgo * 1000),
    lastReviewedAt: new Date(now - 60_000),
    seenCount: 3,
    correctCount: 2,
    ease: 2.5,
    intervalDays: 1,
    repetitions: 1,
    bookmarked: false,
    status: "review",
    ...overrides,
  };
}

async function getRecommendations() {
  return request(app)
    .get("/api/recommend")
    .set("Authorization", "Bearer test-token");
}

describe("/api/recommend with ML ranking", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    verifyIdToken.mockResolvedValue(decodedToken("user-1"));
    getDueReviewsMock.mockResolvedValue([]);
    predictLearningItemsMock.mockResolvedValue(null);
    firestoreMocks.commit.mockResolvedValue(undefined);
  });

  it("uses prior progress, ranks low probabilities first, and batches predictions", async () => {
    const firstDue = dueItem("tie_earlier", 400, {
      seenCount: 2,
      correctCount: 9,
    });
    const secondDue = dueItem("tie_later", 300, {
      seenCount: -1,
      correctCount: 4,
      lastReviewedAt: null,
    });
    const highProbability = dueItem("high", 200);
    const lowProbability = dueItem("low", 100);
    getDueReviewsMock.mockResolvedValue([
      firstDue,
      secondDue,
      highProbability,
      lowProbability,
    ]);
    predictLearningItemsMock.mockResolvedValue({
      modelVersion: "model-from-response",
      predictions: [
        { itemId: "tie_earlier", probability: 0.4 },
        { itemId: "tie_later", probability: 0.4 },
        { itemId: "high", probability: 0.9 },
        { itemId: "low", probability: 0.1 },
      ],
    });

    const response = await getRecommendations();

    expect(response.status).toBe(200);
    expect(response.body.map((item: { itemId: string }) => item.itemId)).toEqual([
      "low",
      "tie_earlier",
      "tie_later",
      "high",
    ]);
    expect(response.body.map((item: { probability: number }) => item.probability))
      .toEqual([0.1, 0.4, 0.4, 0.9]);

    const [inputs] = predictLearningItemsMock.mock.calls[0];
    expect(inputs).toHaveLength(4);
    expect(inputs[0]).toMatchObject({
      itemId: "tie_earlier",
      itemSeenBefore: 2,
      itemCorrectBefore: 2,
    });
    expect(inputs[0].deltaSeconds).toBeGreaterThan(0);
    expect(inputs[0].deltaSeconds).toBeLessThan(62);
    expect(inputs[1]).toEqual({
      itemId: "tie_later",
      deltaSeconds: null,
      itemSeenBefore: 0,
      itemCorrectBefore: 0,
    });

    expect(firestoreMocks.set).toHaveBeenCalledTimes(4);
    const savedPredictions = firestoreMocks.set.mock.calls.map(
      ([, data]) => data as Record<string, unknown>,
    );
    expect(savedPredictions[0]).toMatchObject({
      itemId: "tie_earlier",
      probability: 0.4,
      modelVersion: "model-from-response",
      at: expect.any(Timestamp),
    });
    expect(firestoreMocks.commit).toHaveBeenCalledOnce();
  });

  it("returns the SRS list unchanged when the ML service has no result", async () => {
    const due = [dueItem("first", 200), dueItem("second", 100)];
    getDueReviewsMock.mockResolvedValue(due);
    predictLearningItemsMock.mockResolvedValue(null);

    const response = await getRecommendations();

    expect(response.status).toBe(200);
    expect(response.body.map((item: { itemId: string }) => item.itemId)).toEqual([
      "first",
      "second",
    ]);
    expect(response.body.every((item: { probability: unknown }) =>
      item.probability === null,
    )).toBe(true);
    expect(firestoreMocks.set).not.toHaveBeenCalled();
    expect(firestoreMocks.commit).not.toHaveBeenCalled();
  });

  it("does not call ML or write predictions when the user has no due progress", async () => {
    getDueReviewsMock.mockResolvedValue([]);

    const response = await getRecommendations();

    expect(response.status).toBe(200);
    expect(response.body).toEqual([]);
    expect(predictLearningItemsMock).not.toHaveBeenCalled();
    expect(firestoreMocks.set).not.toHaveBeenCalled();
    expect(firestoreMocks.commit).not.toHaveBeenCalled();
  });

  it("returns predictions when persisting the batch fails", async () => {
    getDueReviewsMock.mockResolvedValue([dueItem("word_a", 100)]);
    predictLearningItemsMock.mockResolvedValue({
      modelVersion: "model-from-response",
      predictions: [{ itemId: "word_a", probability: 0.25 }],
    });
    firestoreMocks.commit.mockRejectedValueOnce(
      new Error("Firestore write unavailable"),
    );
    const logError = vi.spyOn(console, "error").mockImplementation(() => {});

    try {
      const response = await getRecommendations();
      await vi.waitFor(() => expect(logError).toHaveBeenCalledOnce());

      expect(response.status).toBe(200);
      expect(response.body[0]).toMatchObject({
        itemId: "word_a",
        probability: 0.25,
      });
    } finally {
      logError.mockRestore();
    }
  });
});
