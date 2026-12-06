import { randomUUID } from "node:crypto";
import { afterEach, describe, expect, it } from "vitest";
import { db } from "../firebase";
import { submitAttempt, submitReview } from "./attempts.service";

const emulatorTest = process.env.RUN_FIRESTORE_INTEGRATION === "true";
const testUserIds: string[] = [];
const questionIds: string[] = [];

describe.skipIf(!emulatorTest)("attempt transactions (Firestore Emulator)", () => {
  afterEach(async () => {
    await Promise.all([
      ...testUserIds.splice(0).map((uid) =>
        db.recursiveDelete(db.collection("users").doc(uid)),
      ),
      ...questionIds
        .splice(0)
        .map((id) => db.collection("questions").doc(id).delete()),
    ]);
  });

  it("records first and repeated wrong flashcard reviews from prior state only", async () => {
    const uid = `test-${randomUUID()}`;
    testUserIds.push(uid);
    const firstAt = new Date("2026-01-01T10:00:00.000Z");
    const secondAt = new Date("2026-01-02T12:00:00.000Z");

    const first = await submitReview(
      uid,
      {
        wordId: "word_a",
        quality: 4,
        responseTimeMs: 1200,
        tzOffsetMinutes: 0,
      },
      firstAt,
    );
    const firstAttempt = await db
      .collection("users")
      .doc(uid)
      .collection("attempts")
      .doc(first.attemptId)
      .get();

    expect(firstAttempt.data()).toMatchObject({
      itemId: "word_a",
      isFirstSeen: true,
      deltaSeconds: null,
      itemSeenBefore: 0,
      itemCorrectBefore: 0,
      userAttemptsBefore: 0,
      userAccuracyBefore: null,
      srsEaseBefore: null,
      srsIntervalBefore: null,
      overdueSeconds: null,
      correct: true,
      quality: 4,
    });

    const second = await submitReview(
      uid,
      {
        wordId: "word_a",
        quality: 1,
        responseTimeMs: 900,
        tzOffsetMinutes: 0,
      },
      secondAt,
    );
    const secondAttempt = await db
      .collection("users")
      .doc(uid)
      .collection("attempts")
      .doc(second.attemptId)
      .get();
    const progress = await db
      .collection("users")
      .doc(uid)
      .collection("progress")
      .doc("word_a")
      .get();

    expect(secondAttempt.data()).toMatchObject({
      isFirstSeen: false,
      deltaSeconds: 93_600,
      itemSeenBefore: 1,
      itemCorrectBefore: 1,
      userAttemptsBefore: 1,
      userAccuracyBefore: 1,
      srsEaseBefore: 2.5,
      srsIntervalBefore: 1,
      overdueSeconds: 7_200,
      correct: false,
      score: 0,
      quality: 1,
    });
    expect(progress.data()).toMatchObject({
      repetitions: 0,
      intervalDays: 1,
      seenCount: 2,
      correctCount: 1,
    });
  });

  it("records question attempts without updating vocabulary progress", async () => {
    const uid = `test-${randomUUID()}`;
    const itemId = `question-${randomUUID()}`;
    testUserIds.push(uid);
    questionIds.push(itemId);
    await db.collection("questions").doc(itemId).set({
      id: itemId,
      skill: "vocabulary",
      gameType: "multiple_choice",
      topic: "greetings",
      level: 1,
      wordId: "word_a",
    });

    const result = await submitAttempt(
      uid,
      {
        skill: "vocabulary",
        gameType: "multiple_choice",
        itemType: "question",
        itemId,
        correct: false,
        responseTimeMs: 800,
        tzOffsetMinutes: 0,
      },
      new Date("2026-01-01T10:00:00.000Z"),
    );
    const attempt = await db
      .collection("users")
      .doc(uid)
      .collection("attempts")
      .doc(result.attemptId)
      .get();
    const progress = await db
      .collection("users")
      .doc(uid)
      .collection("progress")
      .doc("word_a")
      .get();

    expect(attempt.data()).toMatchObject({
      itemType: "question",
      topic: "greetings",
      level: 1,
      itemSeenBefore: 0,
      userAttemptsBefore: 0,
      quality: 1,
      correct: false,
      itemSource: "curated",
    });
    expect(progress.exists).toBe(false);
  });

  it("records generatedQuestions attempts with itemSource ai", async () => {
    const uid = `test-${randomUUID()}`;
    const itemId = `gq_test_${randomUUID().replace(/-/g, "")}`;
    testUserIds.push(uid);
    await db.collection("generatedQuestions").doc(itemId).set({
      id: itemId,
      source: "ai",
      lessonId: "present_simple",
      skill: "grammar",
      gameType: "multiple_choice",
      topic: "grammar_present_simple",
      level: 1,
    });

    try {
      const result = await submitAttempt(
        uid,
        {
          skill: "grammar",
          gameType: "multiple_choice",
          itemType: "question",
          itemId,
          correct: true,
          responseTimeMs: 1100,
          tzOffsetMinutes: -420,
        },
        new Date("2026-01-01T10:00:00.000Z"),
      );
      const attempt = await db
        .collection("users")
        .doc(uid)
        .collection("attempts")
        .doc(result.attemptId)
        .get();

      expect(attempt.data()).toMatchObject({
        itemType: "question",
        itemId,
        topic: "grammar_present_simple",
        level: 1,
        correct: true,
        quality: 4,
        itemSource: "ai",
      });
    } finally {
      await db.collection("generatedQuestions").doc(itemId).delete();
    }
  });
});
