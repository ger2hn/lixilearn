import { randomUUID } from "node:crypto";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { app } from "./app";
import { auth, db } from "./firebase";
import { resetPlacementRateLimits } from "./services/placement-rate-limit";
import { setRoadmapGeneratorForTests } from "./services/roadmaps.service";
import { seedPlacementBank } from "./services/placement-bank";

const emulatorTest = process.env.RUN_FIRESTORE_INTEGRATION === "true";
const projectId = process.env.FIREBASE_PROJECT_ID ?? "demo-lixilearn";
const authHost = process.env.FIREBASE_AUTH_EMULATOR_HOST ?? "127.0.0.1:9099";
const firestoreHost = process.env.FIRESTORE_EMULATOR_HOST ?? "127.0.0.1:8080";

interface EmulatorUser { uid: string; idToken: string; }

async function createUser(): Promise<EmulatorUser> {
  const response = await fetch(
    `http://${authHost}/identitytoolkit.googleapis.com/v1/accounts:signUp?key=fake-api-key`,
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
    !response.ok || typeof payload !== "object" || payload === null ||
    !("localId" in payload) || typeof payload.localId !== "string" ||
    !("idToken" in payload) || typeof payload.idToken !== "string"
  ) throw new Error(`Auth Emulator signup failed (${response.status})`);
  return { uid: payload.localId, idToken: payload.idToken };
}

function authHeader(user: EmulatorUser) {
  return { Authorization: `Bearer ${user.idToken}` };
}

function documentUrl(path: string): string {
  return `http://${firestoreHost}/v1/projects/${projectId}/databases/(default)/documents/${path}`;
}

const roadmapRequest = {
  source: "manual",
  currentLevel: "a1",
  targetLevel: "b1",
  purpose: "workplace",
  vocabTopics: [{ id: "office_vocabulary", name: "Office vocabulary", level: 1 }],
};

describe.skipIf(!emulatorTest)("Placement and roadmaps (Auth/Firestore Emulator)", () => {
  let owner: EmulatorUser;
  let other: EmulatorUser;
  const lessonId = `roadmap_grammar_${randomUUID().replaceAll("-", "_")}`;

  beforeAll(async () => {
    [owner, other] = await Promise.all([createUser(), createUser()]);
    await seedPlacementBank();
    await db.collection("lessons").doc(lessonId).set({
      id: lessonId,
      skill: "grammar",
      title: "Present Simple",
      level: 1,
    });
  });

  afterAll(() => {
    setRoadmapGeneratorForTests();
    resetPlacementRateLimits();
  });

  it("saves onboarding and returns it from GET /me", async () => {
    const input = {
      completed: false,
      purpose: "workplace",
      purposeNote: "Meetings and emails",
      targetLevel: "b2",
      dailyMinutes: 30,
      placementStatus: "none",
    };
    const saved = await request(app).put("/api/me/onboarding").set(authHeader(owner)).send(input);
    expect(saved.status).toBe(200);
    const profile = await request(app).get("/api/me").set(authHeader(owner));
    expect(profile.status).toBe(200);
    expect(profile.body.onboarding).toMatchObject(input);
    expect(profile.body.onboarding.completedAt).toBeNull();
  });

  it("seeds the bank idempotently and serves balanced private questions with review history", async () => {
    expect(await seedPlacementBank()).toBe(160);
    expect(await seedPlacementBank()).toBe(160);
    expect((await db.collection("placementBank").get()).size).toBe(160);
    const saved = await request(app).put("/api/me/onboarding").set(authHeader(owner)).send({
      completed: false, purpose: "travel", targetLevel: "b2", placementStatus: "none",
    });
    expect(saved.status).toBe(200);

    const started = await request(app).post("/api/placement/start").set(authHeader(owner)).send({});
    expect(started.status).toBe(201);
    expect(started.body.questions).toHaveLength(20);
    expect(started.body.questions.every((question: Record<string, unknown>) =>
      !("answer" in question) && !("explanationVi" in question),
    )).toBe(true);
    for (const level of ["a1", "a2", "b1", "b2", "c1"]) {
      const levelQuestions = started.body.questions.filter((question: { level: string }) => question.level === level);
      expect(levelQuestions).toHaveLength(4);
      expect(levelQuestions.filter((question: { skill: string }) => question.skill === "grammar")).toHaveLength(1);
      expect(levelQuestions.filter((question: { skill: string }) => question.skill === "vocab")).toHaveLength(1);
      const reading = levelQuestions.filter((question: { skill: string }) => question.skill === "reading");
      expect(reading).toHaveLength(2);
      expect(reading[0].passageId).toBe(reading[1].passageId);
      expect(reading[0].passage).toBe(reading[1].passage);
    }
    const privateRef = db.collection("users").doc(owner.uid).collection("placements").doc(started.body.placementId);
    const privateDoc = await privateRef.get();
    expect(privateDoc.data()).toMatchObject({ source: "bank", purpose: "travel", targetLevel: "b2" });
    expect(privateDoc.data()?.questions[0]).toHaveProperty("answer");
    expect((await db.collection("users").doc(owner.uid).collection("attempts").get()).size).toBe(0);
    expect((await db.collection("users").doc(owner.uid).collection("progress").get()).size).toBe(0);

    const answers = (privateDoc.data()!.questions as Array<{ questionId: string; answer: string }>).map((question) => ({ questionId: question.questionId, choice: question.answer }));
    const submitted = await request(app).post(`/api/placement/${started.body.placementId}/submit`).set(authHeader(owner)).send({ answers });
    expect(submitted.status).toBe(200);
    expect(submitted.body.currentLevel).toBe("c1");
    expect((await request(app).post("/api/placement/start").set(authHeader(owner)).send({})).status).toBe(201);
    const page = await request(app).get("/api/placement?limit=1").set(authHeader(owner));
    expect(page.status).toBe(200);
    expect(page.body.items).toHaveLength(1);
    expect(page.body.nextCursor).toBeTruthy();
    const nextPage = await request(app).get(`/api/placement?limit=1&cursor=${page.body.nextCursor}`).set(authHeader(owner));
    expect(nextPage.body.items).toHaveLength(1);
    const detail = await request(app).get(`/api/placement/${started.body.placementId}`).set(authHeader(owner));
    expect(detail.status).toBe(200);
    expect(detail.body.questions).toHaveLength(20);
    expect(detail.body.questions[0]).toHaveProperty("userAnswer");
    expect(detail.body.questions[0]).toHaveProperty("correctAnswer");
    expect((await request(app).get(`/api/placement/${started.body.placementId}`).set(authHeader(other))).status).toBe(404);
    expect((await request(app).get("/api/placement").set(authHeader(other))).body.items).toHaveLength(0);
    expect((await db.collection("users").doc(owner.uid).collection("attempts").get()).size).toBe(0);
  }, 30_000);

  it("returns a clear service error when a required bank skill is missing", async () => {
    resetPlacementRateLimits();
    const bank = await db.collection("placementBank").get();
    const grammar = bank.docs.filter((document) => document.data().level === "a1" && document.data().skill === "grammar");
    const batch = db.batch();
    grammar.forEach((document) => batch.delete(document.ref));
    await batch.commit();
    try {
      const response = await request(app).post("/api/placement/start").set(authHeader(other)).send({});
      expect(response.status).toBe(503);
      expect(response.body.code).toBe("PLACEMENT_BANK_UNAVAILABLE");
    } finally {
      await seedPlacementBank();
    }
  }, 30_000);

  it("avoids questions from earlier tests while unseen bank items remain and keeps the hourly limit", async () => {
    resetPlacementRateLimits();
    const first = await request(app).post("/api/placement/start").set(authHeader(other)).send({});
    const second = await request(app).post("/api/placement/start").set(authHeader(other)).send({});
    expect(first.status).toBe(201);
    expect(second.status).toBe(201);
    const firstIds = new Set(first.body.questions.map((question: { questionId: string }) => question.questionId));
    expect(second.body.questions.some((question: { questionId: string }) => firstIds.has(question.questionId))).toBe(false);
    const third = await request(app).post("/api/placement/start").set(authHeader(other)).send({});
    expect(third.status).toBe(201);
    expect((await request(app).post("/api/placement/start").set(authHeader(other)).send({})).status).toBe(429);
  }, 30_000);

  it("filters invalid AI refs and returns a template draft when Gemini fails", async () => {
    const invalidRefModel = {
      title: "Work plan",
      steps: [
        { title: "Vocabulary", kind: "vocab_topic", ref: "office_vocabulary", level: 1 },
        { title: "Grammar", kind: "grammar_lesson", ref: lessonId },
        { title: "Unknown lesson", kind: "grammar_lesson", ref: "missing_lesson" },
      ],
    };
    setRoadmapGeneratorForTests(async () => invalidRefModel);
    const aiDraft = await request(app).post("/api/roadmap/generate")
      .set(authHeader(owner)).send(roadmapRequest);
    expect(aiDraft.status).toBe(200);
    expect(aiDraft.body.generatedBy).toBe("ai");
    expect(aiDraft.body.draft.steps).toHaveLength(2);
    expect(aiDraft.body.draft.steps.map((step: { ref: string }) => step.ref))
      .toEqual(["office_vocabulary", lessonId]);
    expect((await db.collection("users").doc(owner.uid).collection("roadmaps").get()).size).toBe(0);

    setRoadmapGeneratorForTests(async () => { throw new Error("mock Gemini unavailable"); });
    const fallback = await request(app).post("/api/roadmap/generate")
      .set(authHeader(owner)).send(roadmapRequest);
    expect(fallback.status).toBe(200);
    expect(fallback.body.generatedBy).toBe("template");
    expect(fallback.body.draft.steps.length).toBeGreaterThan(0);
    const grammarLessons = await db.collection("lessons").where("skill", "==", "grammar").get();
    const allowedRefs = new Set(["office_vocabulary", ...grammarLessons.docs.map((document) => document.id)]);
    expect(fallback.body.draft.steps.every((step: { ref?: string }) =>
      !step.ref || allowedRefs.has(step.ref),
    )).toBe(true);
  }, 30_000);

  it("saves, ticks, activates, archives, lists, isolates, and deletes roadmaps", async () => {
    const createBody = (title: string) => ({
      title,
      goal: { purpose: "workplace", targetLevel: "b1" },
      currentLevel: "a1",
      source: "manual",
      steps: [
        { id: "step_01", order: 1, title: "Vocabulary", kind: "vocab_topic", ref: "office_vocabulary", level: 1, done: false },
        { id: "step_02", order: 2, title: "Grammar", kind: "grammar_lesson", ref: lessonId, done: false },
      ],
    });
    const first = await request(app).post("/api/roadmaps").set(authHeader(owner)).send(createBody("First plan"));
    expect(first.status).toBe(201);
    expect(first.body.status).toBe("active");
    const firstId = first.body.id as string;
    const ticked = await request(app).put(`/api/roadmaps/${firstId}/steps/step_01`)
      .set(authHeader(owner)).send({ done: true });
    expect(ticked.status).toBe(200);
    expect(ticked.body.steps[0]).toMatchObject({ done: true, doneAt: expect.any(String) });
    const unticked = await request(app).put(`/api/roadmaps/${firstId}/steps/step_01`)
      .set(authHeader(owner)).send({ done: false });
    expect(unticked.body.steps[0].doneAt).toBeUndefined();

    const second = await request(app).post("/api/roadmaps").set(authHeader(owner)).send(createBody("Second plan"));
    expect(second.status).toBe(201);
    const secondId = second.body.id as string;
    expect((await request(app).get(`/api/roadmaps/${firstId}`).set(authHeader(owner))).body.status).toBe("archived");
    expect((await request(app).put(`/api/roadmaps/${firstId}`).set(authHeader(owner)).send({ status: "active" })).body.status)
      .toBe("active");
    expect((await request(app).get(`/api/roadmaps/${secondId}`).set(authHeader(owner))).body.status).toBe("archived");
    expect((await request(app).put(`/api/roadmaps/${firstId}`).set(authHeader(owner)).send({ title: "Renamed" })).body.title)
      .toBe("Renamed");
    expect((await request(app).get("/api/roadmaps").set(authHeader(owner))).body).toHaveLength(2);

    expect((await request(app).get(`/api/roadmaps/${firstId}`).set(authHeader(other))).status).toBe(404);
    expect((await request(app).get("/api/roadmaps").set(authHeader(other))).body).toHaveLength(0);
    expect((await request(app).delete(`/api/roadmaps/${firstId}`).set(authHeader(other))).status).toBe(404);

    const clientWrite = await fetch(`${documentUrl(`users/${owner.uid}/roadmaps/${firstId}`)}?updateMask.fieldPaths=title`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${owner.idToken}`, "Content-Type": "application/json" },
      body: JSON.stringify({ fields: { title: { stringValue: "forbidden" } } }),
    });
    expect(clientWrite.status).toBe(403);

    expect((await request(app).delete(`/api/roadmaps/${secondId}`).set(authHeader(owner))).status).toBe(204);
    expect((await request(app).delete(`/api/roadmaps/${firstId}`).set(authHeader(owner))).status).toBe(204);
    expect((await request(app).get("/api/roadmaps").set(authHeader(owner))).body).toHaveLength(0);
  }, 30_000);
});
