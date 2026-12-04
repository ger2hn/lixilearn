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
    await db.collection("users").doc(otherUid).set({ displayName: "Other" });
  });

  afterAll(async () => {
    env.geminiApiKey = originalGeminiApiKey;
    if (user) {
      await Promise.all([
        db.recursiveDelete(db.collection("users").doc(user.uid)),
        auth.deleteUser(user.uid),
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
    expect(recommendation.body[0]).toMatchObject({
      itemId: "due_word",
      probability: null,
    });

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
});
