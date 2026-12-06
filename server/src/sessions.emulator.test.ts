import { randomUUID } from "node:crypto";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { app } from "./app";
import { auth, db } from "./firebase";

const emulatorTest = process.env.RUN_FIRESTORE_INTEGRATION === "true";
const projectId = process.env.FIREBASE_PROJECT_ID ?? "demo-lixilearn";
const authEmulatorHost = process.env.FIREBASE_AUTH_EMULATOR_HOST ?? "127.0.0.1:9099";
const firestoreEmulatorHost = process.env.FIRESTORE_EMULATOR_HOST ?? "127.0.0.1:8080";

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

function sessionBody(sessionId: string, title: string) {
  return {
    sessionId,
    source: "grammar",
    mode: "practice",
    gameTypes: ["multiple_choice"],
    topic: "tenses",
    lessonId: "present_simple",
    level: 1,
    title,
    questions: [
      {
        questionId: `q_${sessionId}`,
        itemType: "question",
        gameType: "multiple_choice",
        prompt: "She ___ to work every day.",
        options: ["walks", "walk"],
        correctAnswer: "walks",
        explanation: "Third-person singular takes -s.",
        explanationVi: "Ngôi thứ ba số ít dùng động từ thêm -s.",
        userAnswer: "walks",
        correct: true,
      },
      {
        questionId: `q2_${sessionId}`,
        itemType: "question",
        gameType: "fill_blank",
        prompt: "They ___ the plan.",
        options: ["abandon", "abandons"],
        correctAnswer: "abandon",
        explanation: "Plural subjects use the base form.",
        userAnswer: "abandons",
        correct: false,
      },
    ],
  };
}

describe.skipIf(!emulatorTest)("Question sessions (Auth/Firestore Emulator)", () => {
  let userA: EmulatorUser;
  let userB: EmulatorUser;

  beforeAll(async () => {
    [userA, userB] = await Promise.all([createEmulatorUser(), createEmulatorUser()]);
  });

  afterAll(async () => {
    await Promise.all(
      [userA, userB].filter(Boolean).map(async (user) => {
        await db.recursiveDelete(db.collection("users").doc(user.uid));
        await auth.deleteUser(user.uid);
      }),
    );
  });

  it("creates, paginates, reads, replays, deletes, isolates users, and preserves attempts", async () => {
    const id1 = `s_${randomUUID()}`;
    const id2 = `s_${randomUUID()}`;
    const id3 = `s_${randomUUID()}`;
    const idB = `s_${randomUUID()}`;
    const post = (user: EmulatorUser, sessionId: string, title: string) =>
      request(app)
        .post("/api/sessions")
        .set("Authorization", `Bearer ${user.idToken}`)
        .send(sessionBody(sessionId, title));

    const created1 = await post(userA, id1, "Present Simple · first");
    expect(created1.status).toBe(201);
    expect(created1.body).toMatchObject({
      id: id1,
      source: "grammar",
      attemptCount: 2,
      correctCount: 1,
      total: 2,
    });
    expect(created1.body.questions).toHaveLength(2);

    // Cùng khóa idempotency được dùng khi mobile thử gửi lại âm thầm.
    expect((await post(userA, id1, "Present Simple · first")).status).toBe(201);
    expect((await post(userA, id2, "Present Simple · second")).status).toBe(201);
    expect((await post(userA, id3, "Present Simple · third")).status).toBe(201);
    expect((await post(userB, idB, "User B session")).status).toBe(201);

    await db.collection("users").doc(userA.uid).collection("attempts").doc("keep_after_delete").set({
      itemId: "q_keep",
      correct: true,
    });

    const firstPage = await request(app)
      .get("/api/sessions?limit=2")
      .set("Authorization", `Bearer ${userA.idToken}`);
    expect(firstPage.status).toBe(200);
    expect(firstPage.body.items).toHaveLength(2);
    expect(firstPage.body.items[0]).not.toHaveProperty("questions");
    expect(firstPage.body.nextCursor).toBeTruthy();

    const secondPage = await request(app)
      .get(`/api/sessions?limit=2&cursor=${firstPage.body.nextCursor}`)
      .set("Authorization", `Bearer ${userA.idToken}`);
    expect(secondPage.status).toBe(200);
    expect(secondPage.body.items).toHaveLength(1);
    expect(secondPage.body.nextCursor).toBeNull();

    const progress = await request(app)
      .get("/api/practice/progress")
      .set("Authorization", `Bearer ${userA.idToken}`);
    expect(progress.status).toBe(200);
    expect(progress.body).toContainEqual(expect.objectContaining({
      topicId: "present_simple",
      levelsCompleted: [],
      nextLevelAvailable: 1,
    }));

    const detail = await request(app)
      .get(`/api/sessions/${id1}`)
      .set("Authorization", `Bearer ${userA.idToken}`);
    expect(detail.status).toBe(200);
    expect(detail.body.questions[0]).toMatchObject({
      questionId: `q_${id1}`,
      userAnswer: "walks",
      correct: true,
    });

    const replay = await request(app)
      .put(`/api/sessions/${id1}/result`)
      .set("Authorization", `Bearer ${userA.idToken}`)
      .send({
        answers: [
          { itemId: `q_${id1}`, userAnswer: "walk", correct: false },
          { itemId: `q2_${id1}`, userAnswer: "abandon", correct: true },
        ],
      });
    expect(replay.status).toBe(200);
    expect(replay.body).toMatchObject({ attemptCount: 2, correctCount: 1, total: 2 });
    expect(replay.body.questions[0]).toMatchObject({ userAnswer: "walk", correct: false });
    expect(replay.body.questions[1]).toMatchObject({ userAnswer: "abandon", correct: true });
    expect(replay.body.questions[0].prompt).toBe(detail.body.questions[0].prompt);

    const ownDocument = await fetch(documentUrl(`users/${userA.uid}/sessions/${id1}`), {
      headers: { Authorization: `Bearer ${userA.idToken}` },
    });
    expect(ownDocument.status).toBe(200);
    const deniedRead = await fetch(documentUrl(`users/${userA.uid}/sessions/${id1}`), {
      headers: { Authorization: `Bearer ${userB.idToken}` },
    });
    expect(deniedRead.status).toBe(403);
    const deniedWrite = await fetch(
      `${documentUrl(`users/${userA.uid}/sessions/${id1}`)}?updateMask.fieldPaths=title`,
      {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${userA.idToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ fields: { title: { stringValue: "client write" } } }),
      },
    );
    expect(deniedWrite.status).toBe(403);

    const deleted = await request(app)
      .delete(`/api/sessions/${id1}`)
      .set("Authorization", `Bearer ${userA.idToken}`);
    expect(deleted.status).toBe(204);
    expect(
      (await request(app).get(`/api/sessions/${id1}`).set("Authorization", `Bearer ${userA.idToken}`)).status,
    ).toBe(404);
    expect(
      await db.collection("users").doc(userA.uid).collection("attempts").doc("keep_after_delete").get(),
    ).toMatchObject({ exists: true });
    expect(
      (await request(app).get(`/api/sessions/${idB}`).set("Authorization", `Bearer ${userB.idToken}`)).status,
    ).toBe(200);
  }, 30_000);

  it("unlocks level two at the 80 percent threshold and isolates topic progress by uid", async () => {
    const sessionId = `level_${randomUUID()}`;
    const topicId = `level_topic_${randomUUID()}`;
    const body = {
      ...sessionBody(sessionId, "Level one result"),
      level: 1,
      lessonId: topicId,
    };
    body.questions = [body.questions[0]];
    const create = await request(app)
      .post("/api/sessions")
      .set("Authorization", `Bearer ${userA.idToken}`)
      .send(body);
    expect(create.status).toBe(201);

    const userAProgress = await request(app)
      .get("/api/practice/progress")
      .set("Authorization", `Bearer ${userA.idToken}`);
    expect(userAProgress.body).toContainEqual(expect.objectContaining({
      topicId,
      levelsCompleted: [1],
      nextLevelAvailable: 2,
    }));
    const userBProgress = await request(app)
      .get("/api/practice/progress")
      .set("Authorization", `Bearer ${userB.idToken}`);
    expect(userBProgress.status).toBe(200);
    expect(userBProgress.body).not.toContainEqual(expect.objectContaining({ topicId }));
  });
});
