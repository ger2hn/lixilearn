import { randomUUID } from "node:crypto";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { env } from "./config/env";
import { auth, db } from "./firebase";
import { app } from "./app";

const emulatorTest = process.env.RUN_FIRESTORE_INTEGRATION === "true";
const projectId = process.env.FIREBASE_PROJECT_ID ?? "demo-lixilearn";
const authEmulatorHost =
  process.env.FIREBASE_AUTH_EMULATOR_HOST ?? "127.0.0.1:9099";
const firestoreEmulatorHost =
  process.env.FIRESTORE_EMULATOR_HOST ?? "127.0.0.1:8080";
const contentSuffix = randomUUID();
const testLessonId = `api-lesson-${contentSuffix}`;
const testTopicId = `api-topic-${contentSuffix}`;
const testQuestionId = `api-question-${contentSuffix}`;
const legacyQuestionId = `api-legacy-question-${contentSuffix}`;

interface EmulatorUser {
  uid: string;
  idToken: string;
}

async function createEmulatorUser(): Promise<EmulatorUser> {
  const response = await fetch(
    `http://${authEmulatorHost}/identitytoolkit.googleapis.com/v1/accounts:signUp?key=fake-api-key`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: `${randomUUID()}@example.test`,
        password: "LocalTestPassword123!",
        returnSecureToken: true,
      }),
    },
  );
  const payload: unknown = await response.json();
  if (
    !response.ok ||
    typeof payload !== "object" ||
    payload === null ||
    !("localId" in payload) ||
    typeof payload.localId !== "string" ||
    !("idToken" in payload) ||
    typeof payload.idToken !== "string"
  ) {
    throw new Error(`Could not create an Auth Emulator user (${response.status})`);
  }
  return { uid: payload.localId, idToken: payload.idToken };
}

function documentUrl(path: string): string {
  return `http://${firestoreEmulatorHost}/v1/projects/${projectId}/databases/(default)/documents/${path}`;
}

describe.skipIf(!emulatorTest)("API and Firestore rules (Emulator)", () => {
  let user: EmulatorUser;
  let otherUid: string;
  let originalGeminiApiKey: string | undefined;

  beforeAll(async () => {
    user = await createEmulatorUser();
    otherUid = `other-${randomUUID()}`;
    originalGeminiApiKey = env.geminiApiKey;
    env.geminiApiKey = undefined;
    await Promise.all([
      db.collection("users").doc(otherUid).set({ displayName: "Other" }),
      db.collection("lessons").doc(testLessonId).set({
        id: testLessonId,
        skill: "grammar",
        topic: testTopicId,
        level: 1,
        title: "API test lesson",
        content: "Original API test content.",
      }),
      db.collection("questions").doc(testQuestionId).set({
        id: testQuestionId,
        lessonId: testLessonId,
        skill: "grammar",
        gameType: "multiple_choice",
        topic: testTopicId,
        level: 1,
        prompt: "Choose the test answer.",
        options: ["correct", "incorrect"],
        answer: "correct",
        explanation: "This is the test answer.",
        promptVi: "Chọn đáp án đúng.",
        explanationVi: "Đây là đáp án đúng.",
        sentenceVi: "Câu này có nghĩa là một lời nhắc kiểm thử.",
        reviewed: false,
      }),
      db.collection("questions").doc(legacyQuestionId).set({
        id: legacyQuestionId,
        lessonId: testLessonId,
        skill: "grammar",
        gameType: "multiple_choice",
        topic: testTopicId,
        level: 1,
        prompt: "Choose the legacy answer.",
        options: ["legacy correct", "legacy incorrect"],
        answer: "legacy correct",
        explanation: "This legacy question has no Vietnamese fields.",
        reviewed: false,
      }),
    ]);
  });

  afterAll(async () => {
    env.geminiApiKey = originalGeminiApiKey;
    if (user) {
      await Promise.all([
        db.recursiveDelete(db.collection("users").doc(user.uid)),
        auth.deleteUser(user.uid),
        db.collection("lessons").doc(testLessonId).delete(),
        db.collection("questions").doc(testQuestionId).delete(),
        db.collection("questions").doc(legacyQuestionId).delete(),
      ]);
    }
    if (otherUid) {
      await db.recursiveDelete(db.collection("users").doc(otherUid));
    }
  });

  it("authenticates API calls and exercises review, attempts, chat and recommendations", async () => {
    expect((await request(app).get("/health")).status).toBe(200);
    expect((await request(app).get("/api/me")).status).toBe(401);

    const me = await request(app)
      .get("/api/me")
      .set("Authorization", `Bearer ${user.idToken}`);
    expect(me.status).toBe(200);
    expect(me.body).toMatchObject({
      uid: user.uid,
      role: "user",
      consentData: false,
    });

    const unfilteredLessons = await request(app)
      .get("/api/lessons?skill=&topic=&level=")
      .set("Authorization", `Bearer ${user.idToken}`);
    expect(unfilteredLessons.status).toBe(200);

    const lessons = await request(app)
      .get(`/api/lessons?skill=grammar&topic=${testTopicId}&level=1`)
      .set("Authorization", `Bearer ${user.idToken}`);
    expect(lessons.status).toBe(200);
    expect(lessons.body).toHaveLength(1);
    expect(lessons.body[0].id).toBe(testLessonId);

    const questions = await request(app)
      .get(`/api/questions?lessonId=${testLessonId}`)
      .set("Authorization", `Bearer ${user.idToken}`);
    expect(questions.status).toBe(200);
    expect(questions.body).toHaveLength(2);
    const translatedQuestion = questions.body.find(
      (question: { id: string }) => question.id === testQuestionId,
    );
    const legacyQuestion = questions.body.find(
      (question: { id: string }) => question.id === legacyQuestionId,
    );
    expect(translatedQuestion).toMatchObject({
      promptVi: "Chọn đáp án đúng.",
      explanationVi: "Đây là đáp án đúng.",
      sentenceVi: "Câu này có nghĩa là một lời nhắc kiểm thử.",
    });
    expect(legacyQuestion).toMatchObject({
      prompt: "Choose the legacy answer.",
      answer: "legacy correct",
    });
    expect(legacyQuestion).not.toHaveProperty("promptVi");
    expect(legacyQuestion).not.toHaveProperty("explanationVi");
    expect(legacyQuestion).not.toHaveProperty("sentenceVi");

    expect(
      (
        await request(app)
          .get("/api/questions")
          .set("Authorization", `Bearer ${user.idToken}`)
      ).status,
    ).toBe(400);

    const updatedMe = await request(app)
      .put("/api/me")
      .set("Authorization", `Bearer ${user.idToken}`)
      .send({ displayName: "Emulator Learner", consentData: true });
    expect(updatedMe.status).toBe(200);
    expect(updatedMe.body).toMatchObject({
      displayName: "Emulator Learner",
      consentData: true,
    });

    const review = await request(app)
      .post("/api/review/submit")
      .set("Authorization", `Bearer ${user.idToken}`)
      .send({
        wordId: "test_word",
        quality: 4,
        responseTimeMs: 1200,
        tzOffsetMinutes: -420,
      });
    expect(review.status).toBe(201);

    const gameAttempt = await request(app)
      .post("/api/attempts")
      .set("Authorization", `Bearer ${user.idToken}`)
      .send({
        skill: "vocabulary",
        gameType: "multiple_choice",
        itemType: "word",
        itemId: "game_word",
        correct: false,
        responseTimeMs: 900,
        tzOffsetMinutes: -420,
      });
    expect(gameAttempt.status).toBe(201);

    const dueAt = new Date(Date.now() - 60_000);
    await db
      .collection("users")
      .doc(user.uid)
      .collection("progress")
      .doc("due_word")
      .set({
        ease: 2.5,
        intervalDays: 1,
        repetitions: 1,
        dueAt,
        lastReviewedAt: dueAt,
        seenCount: 1,
        correctCount: 1,
        bookmarked: false,
        status: "review",
      });

    const due = await request(app)
      .get("/api/review/due?limit=1")
      .set("Authorization", `Bearer ${user.idToken}`);
    expect(due.status).toBe(200);
    expect(due.body).toHaveLength(1);
    expect(due.body[0].wordId).toBe("due_word");

    const progress = await request(app)
      .get("/api/words/progress")
      .set("Authorization", `Bearer ${user.idToken}`);
    expect(progress.status).toBe(200);
    expect(progress.body.length).toBeGreaterThanOrEqual(3);

    const bookmark = await request(app)
      .put("/api/words/bookmark_word/bookmark")
      .set("Authorization", `Bearer ${user.idToken}`)
      .send({ bookmarked: true });
    expect(bookmark.status).toBe(200);

    const recommendation = await request(app)
      .get("/api/recommend")
      .set("Authorization", `Bearer ${user.idToken}`);
    expect(recommendation.status).toBe(200);
    expect(recommendation.body[0].itemId).toBe("due_word");
    expect(recommendation.body[0].probability === null || typeof recommendation.body[0].probability === "number").toBe(true);

    const chat = await request(app)
      .post("/api/chat")
      .set("Authorization", `Bearer ${user.idToken}`)
      .send({ message: "Help me review" });
    expect(chat.status).toBe(200);
    expect(chat.body.reply).toContain("not configured");

    const forbiddenClientFields = await request(app)
      .post("/api/review/submit")
      .set("Authorization", `Bearer ${user.idToken}`)
      .send({
        wordId: "test_word",
        quality: 4,
        responseTimeMs: 1200,
        tzOffsetMinutes: 0,
        userAttemptsBefore: 999,
      });
    expect(forbiddenClientFields.status).toBe(400);
  }, 15_000);

  it("records exactly one word attempt and updates its progress", async () => {
    const wordId = `word_${randomUUID().replace(/-/g, "").toLowerCase()}`;
    const response = await request(app)
      .post("/api/attempts")
      .set("Authorization", `Bearer ${user.idToken}`)
      .send({
        skill: "vocabulary",
        gameType: "multiple_choice",
        itemType: "word",
        itemId: wordId,
        correct: true,
        responseTimeMs: 800,
        tzOffsetMinutes: 0,
        topic: "custom_topic",
        level: 2,
      });

    expect(response.status).toBe(201);

    const attempts = await db
      .collection("users")
      .doc(user.uid)
      .collection("attempts")
      .where("itemId", "==", wordId)
      .get();
    expect(attempts.size).toBe(1);
    expect(attempts.docs[0].id).toBe(response.body.attemptId);
    expect(attempts.docs[0].data()).toMatchObject({
      itemType: "word",
      topic: "custom_topic",
      level: 2,
      quality: 4,
      isFirstSeen: true,
      deltaSeconds: null,
    });

    const progress = await db
      .collection("users")
      .doc(user.uid)
      .collection("progress")
      .doc(wordId)
      .get();
    expect(progress.data()).toMatchObject({
      seenCount: 1,
      correctCount: 1,
      repetitions: 1,
      intervalDays: 1,
    });
  }, 15_000);

  it("applies wrong-then-correct SRS progression to a word", async () => {
    const wordId = `word_${randomUUID().replace(/-/g, "").toLowerCase()}`;
    const authorization = `Bearer ${user.idToken}`;
    const submit = (correct: boolean) =>
      request(app)
        .post("/api/attempts")
        .set("Authorization", authorization)
        .send({
          skill: "vocabulary",
          gameType: "fill_blank",
          itemType: "word",
          itemId: wordId,
          correct,
          responseTimeMs: 1000,
          tzOffsetMinutes: 0,
        });

    const first = await submit(false);
    const second = await submit(true);
    expect(first.status).toBe(201);
    expect(second.status).toBe(201);

    const attempts = await db
      .collection("users")
      .doc(user.uid)
      .collection("attempts")
      .where("itemId", "==", wordId)
      .get();
    expect(attempts.size).toBe(2);
    const secondAttempt = attempts.docs.find(
      (attempt) => attempt.id === second.body.attemptId,
    );
    expect(secondAttempt?.data()).toMatchObject({
      itemType: "word",
      correct: true,
      quality: 4,
      isFirstSeen: false,
      itemSeenBefore: 1,
      itemCorrectBefore: 0,
      srsEaseBefore: 1.96,
      srsIntervalBefore: 1,
    });

    const progress = await db
      .collection("users")
      .doc(user.uid)
      .collection("progress")
      .doc(wordId)
      .get();
    expect(progress.data()).toMatchObject({
      seenCount: 2,
      correctCount: 1,
      repetitions: 1,
      intervalDays: 1,
      ease: 1.96,
    });
  }, 15_000);

  it("rejects malformed word IDs, unknown item types, and missing questions", async () => {
    const authorization = `Bearer ${user.idToken}`;
    const post = (body: Record<string, unknown>) =>
      request(app).post("/api/attempts").set("Authorization", authorization).send({
        skill: "vocabulary",
        gameType: "multiple_choice",
        correct: true,
        responseTimeMs: 500,
        tzOffsetMinutes: 0,
        ...body,
      });

    expect(
      (await post({ itemType: "word", itemId: "Bad-Word" })).status,
    ).toBe(400);
    expect(
      (await post({ itemType: "other", itemId: "word_id" })).status,
    ).toBe(400);
    expect(
      (
        await post({
          skill: "grammar",
          itemType: "question",
          itemId: `missing_question_${randomUUID().replace(/-/g, "")}`,
        })
      ).status,
    ).toBe(404);
  }, 15_000);

  it("records a grammar question without changing vocabulary progress", async () => {
    const response = await request(app)
      .post("/api/attempts")
      .set("Authorization", `Bearer ${user.idToken}`)
      .send({
        skill: "grammar",
        gameType: "multiple_choice",
        itemType: "question",
        itemId: testQuestionId,
        correct: true,
        responseTimeMs: 700,
        tzOffsetMinutes: 0,
        topic: "client_topic",
        level: 3,
      });

    expect(response.status).toBe(201);
    const attempt = await db
      .collection("users")
      .doc(user.uid)
      .collection("attempts")
      .doc(response.body.attemptId)
      .get();
    expect(attempt.data()).toMatchObject({
      itemType: "question",
      itemId: testQuestionId,
      topic: "client_topic",
      level: 3,
    });

    const progress = await db
      .collection("users")
      .doc(user.uid)
      .collection("progress")
      .doc(testQuestionId)
      .get();
    expect(progress.exists).toBe(false);
  }, 15_000);

  it("allows clients to read only their own data and denies client writes", async () => {
    const authorization = { Authorization: `Bearer ${user.idToken}` };
    const ownRead = await fetch(documentUrl(`users/${user.uid}`), {
      headers: authorization,
    });
    expect(ownRead.status).toBe(200);

    const otherRead = await fetch(documentUrl(`users/${otherUid}`), {
      headers: authorization,
    });
    expect(otherRead.status).toBe(403);

    const directContentRead = await fetch(
      documentUrl(`lessons/${testLessonId}`),
      { headers: authorization },
    );
    expect(directContentRead.status).toBe(403);

    const write = await fetch(
      `${documentUrl(`users/${user.uid}`)}?updateMask.fieldPaths=displayName`,
      {
        method: "PATCH",
        headers: {
          ...authorization,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          fields: { displayName: { stringValue: "Client write" } },
        }),
      },
    );
    expect(write.status).toBe(403);
  });

  it("syncs K user data under the authenticated UID with validation and deletion", async () => {
    const authz = { Authorization: `Bearer ${user.idToken}` };
    const otherAuth = { Authorization: `Bearer ${(await createEmulatorUser()).idToken}` };
    const otherToken = (await auth.verifyIdToken(otherAuth.Authorization.slice(7))).uid;
    try {
      const bookmark = await request(app).put("/api/bookmarks/grammar/tense/present_simple").set(authz).send({ saved: true });
      expect(bookmark.status).toBe(200);
      expect((await request(app).get("/api/bookmarks/grammar").set(authz)).body).toContainEqual({ kind: "tense", id: "present_simple" });
      expect((await request(app).get("/api/bookmarks/grammar").set(otherAuth)).body).toEqual([]);
      expect((await request(app).put("/api/bookmarks/grammar/tense/present_simple").set(authz).send({ saved: false })).status).toBe(200);

      expect((await request(app).post("/api/reports/question").set(authz).send({ questionId: "reported_q1", source: "ai" })).status).toBe(201);
      expect((await request(app).get("/api/reports/questions").set(authz)).body).toContain("reported_q1");
      expect((await request(app).get("/api/reports/questions").set(otherAuth)).body).toEqual([]);
      expect((await request(app).post("/api/reports/question").set(authz).send({ questionId: "bad/id", source: "ai" })).status).toBe(400);

      const reminders = [{ id: "reminder_1", time: "08:30", active: true, days: { monday: true, tuesday: false, wednesday: false, thursday: false, friday: false, saturday: false, sunday: false }, category: "study" }];
      expect((await request(app).put("/api/settings/reminders").set(authz).send({ reminders })).status).toBe(200);
      expect((await request(app).get("/api/settings/reminders").set(authz)).body.reminders).toEqual(reminders);
      expect((await request(app).get("/api/settings/reminders").set(otherAuth)).body.reminders).toEqual([]);

      expect((await request(app).put("/api/practice/progress/questions").set(authz).send({ completedIds: ["q_1"] })).body.completedIds).toContain("q_1");
      expect((await request(app).get("/api/practice/progress/questions").set(otherAuth)).body.completedIds).toEqual([]);

      const chat = await request(app).post("/api/chat").set(authz).send({ message: "Need one quick tip" });
      expect(chat.status).toBe(200);
      const history = await request(app).get("/api/chat/history?limit=1").set(authz);
      expect(history.status).toBe(200);
      expect(history.body.messages).toHaveLength(1);
      expect(history.body.nextCursor).toBeTruthy();
      const previousPage = await request(app).get(`/api/chat/history?limit=1&cursor=${history.body.nextCursor}`).set(authz);
      expect(previousPage.status).toBe(200);
      expect(previousPage.body.messages).toHaveLength(1);
      expect(previousPage.body.messages[0].role).not.toBe(history.body.messages[0].role);
      expect((await request(app).get("/api/chat/history").set(otherAuth)).body.messages).toEqual([]);
      expect((await request(app).delete("/api/chat/history").set(authz)).status).toBe(204);
      expect((await request(app).get("/api/chat/history").set(authz)).body.messages).toEqual([]);

      await db.collection("users").doc(user.uid).collection("practiceSets").doc("owner_set").set({ questions: [] });
      expect((await request(app).get("/api/practice/sets/owner_set").set(authz)).status).toBe(200);
      expect((await request(app).get("/api/practice/sets/owner_set").set(otherAuth)).status).toBe(404);
    } finally {
      await db.recursiveDelete(db.collection("users").doc(otherToken));
      await auth.deleteUser(otherToken);
    }
  }, 20_000);

  it("stores study streaks transactionally per UID using local calendar dates", async () => {
    const authz = { Authorization: `Bearer ${user.idToken}` };
    const second = await createEmulatorUser();
    const secondUid = (await auth.verifyIdToken(second.idToken)).uid;
    const offset = 420;
    const localToday = new Date(Date.now() - offset * 60_000).toISOString().slice(0, 10);
    const yesterday = new Date(Date.parse(`${localToday}T00:00:00.000Z`) - 86_400_000).toISOString().slice(0, 10);
    const twoDaysAgo = new Date(Date.parse(`${localToday}T00:00:00.000Z`) - 2 * 86_400_000).toISOString().slice(0, 10);
    try {
      const get = await request(app).get(`/api/study-streak?tzOffsetMinutes=${offset}`).set(authz);
      expect(get.status).toBe(200);
      expect((await request(app).get("/api/study-streak").set(authz)).status).toBe(400);
      expect(get.body.today).toBe(localToday);
      expect(get.body.currentStreak).toBe(0);
      expect(get.body.week).toHaveLength(7);
      expect(get.body.week[0].label).toBe("CN");

      const complete = () => request(app).post("/api/study-streak/complete").set(authz).send({ localDate: localToday, tzOffsetMinutes: offset });
      const first = await complete();
      expect(first.status).toBe(200);
      expect(first.body.completedToday).toBe(true);
      expect(first.body.currentStreak).toBe(1);
      const repeat = await complete();
      expect(repeat.body.completedDates).toEqual([localToday]);
      expect(repeat.body.longestStreak).toBe(1);
      expect((await request(app).post("/api/study-streak/complete").set(authz).send({ localDate: yesterday, tzOffsetMinutes: offset })).status).toBe(400);
      expect((await request(app).post("/api/study-streak/complete").set(authz).send({ localDate: "2099-01-01", tzOffsetMinutes: offset })).status).toBe(400);
      expect((await request(app).get(`/api/study-streak?tzOffsetMinutes=${offset}`).set({ Authorization: `Bearer ${second.idToken}` })).body.completedToday).toBe(false);

      const ref = db.collection("users").doc(user.uid).collection("settings").doc("studyStreak");
      await ref.set({ completedDates: [twoDaysAgo, yesterday], longestStreak: 4 });
      expect((await request(app).get(`/api/study-streak?tzOffsetMinutes=${offset}`).set(authz)).body.currentStreak).toBe(2);
      const restarted = await complete();
      expect(restarted.body.currentStreak).toBe(3);
      expect(restarted.body.longestStreak).toBe(4);
      const recentDates = Array.from({ length: 60 }, (_, index) => new Date(Date.parse(`${localToday}T00:00:00.000Z`) - (60 - index) * 86_400_000).toISOString().slice(0, 10));
      await ref.set({ completedDates: recentDates, longestStreak: 60 });
      const capped = await complete();
      expect(capped.body.completedDates).toHaveLength(60);
      expect(new Set(capped.body.completedDates).size).toBe(60);
      await ref.set({ completedDates: [twoDaysAgo], longestStreak: 4 });
      expect((await request(app).get(`/api/study-streak?tzOffsetMinutes=${offset}`).set(authz)).body.currentStreak).toBe(0);

      const boundaryOffset = -600;
      const boundaryExpected = new Date(Date.now() - boundaryOffset * 60_000).toISOString().slice(0, 10);
      expect((await request(app).get(`/api/study-streak?tzOffsetMinutes=${boundaryOffset}`).set(authz)).body.today).toBe(boundaryExpected);
    } finally {
      await db.recursiveDelete(db.collection("users").doc(secondUid));
      await auth.deleteUser(secondUid);
    }
  }, 20_000);
});
