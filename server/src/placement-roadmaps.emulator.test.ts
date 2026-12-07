import { randomUUID } from "node:crypto";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { app } from "./app";
import { env } from "./config/env";
import { auth, db } from "./firebase";
import { resetPlacementRateLimits } from "./services/placement-rate-limit";
import { setPlacementGeneratorForTests } from "./services/placement.service";
import { setRoadmapGeneratorForTests } from "./services/roadmaps.service";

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

const placementPassage = Array.from({ length: 60 }, (_, index) => `reading${index}`).join(" ");

function modelPlacement() {
  const levels = ["a1", "a2", "b1", "b2", "c1"] as const;
  let nonReadingIndex = 0;
  const questions = levels.flatMap((level, levelIndex) =>
    Array.from({ length: 4 }, (_, withinLevel) => {
      const isReading = level === "b1" && withinLevel < 2;
      const skill = isReading
        ? "reading"
        : nonReadingIndex++ < 9 ? "grammar" : "vocabulary";
      const index = levelIndex * 4 + withinLevel + 1;
      return {
        level,
        skill,
        gameType: "multiple_choice",
        prompt: `Choose the correct form for question ${index}: ___`,
        options: ["A", "B", "C", "D"],
        answer: "A",
        explanation: "The first option follows the sentence pattern.",
        explanationVi: "Lựa chọn đầu tiên phù hợp với cấu trúc câu.",
      };
    }),
  );
  return { passage: placementPassage, questions };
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
  let originalGeminiApiKey: string | undefined;
  const lessonId = `roadmap_grammar_${randomUUID().replaceAll("-", "_")}`;

  beforeAll(async () => {
    originalGeminiApiKey = env.geminiApiKey;
    env.geminiApiKey = "emulator-test-key";
    [owner, other] = await Promise.all([createUser(), createUser()]);
    setPlacementGeneratorForTests(async () => modelPlacement());
    await db.collection("lessons").doc(lessonId).set({
      id: lessonId,
      skill: "grammar",
      title: "Present Simple",
      level: 1,
    });
  });

  afterAll(() => {
    env.geminiApiKey = originalGeminiApiKey;
    setPlacementGeneratorForTests();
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

  it("keeps placement answers private, grades by level, and never writes attempts or SRS", async () => {
    const started = await request(app).post("/api/placement/start").set(authHeader(owner)).send({});
    expect(started.status).toBe(201);
    expect(started.body.questions).toHaveLength(20);
    const countByLevel = new Map<string, number>();
    for (const question of started.body.questions as Array<{ level: string }>) {
      countByLevel.set(question.level, (countByLevel.get(question.level) ?? 0) + 1);
    }
    expect([...countByLevel.values()]).toEqual([4, 4, 4, 4, 4]);
    expect(started.body.questions.every((question: Record<string, unknown>) =>
      !("answer" in question) && !("explanation" in question) && !("explanationVi" in question),
    )).toBe(true);
    expect(started.body.questions.filter((question: { skill: string }) => question.skill === "reading"))
      .toHaveLength(2);
    expect(started.body.questions.find((question: { skill: string }) => question.skill === "reading")?.passage)
      .toBe(placementPassage);

    const placementRef = db.collection("users").doc(owner.uid)
      .collection("placements").doc(started.body.placementId);
    const privatePlacement = await placementRef.get();
    expect(privatePlacement.data()?.questions[0]).toHaveProperty("answer", "A");
    expect((await db.collection("users").doc(owner.uid).collection("attempts").get()).size).toBe(0);
    expect((await db.collection("users").doc(owner.uid).collection("progress").get()).size).toBe(0);

    const counts = new Map<string, number>();
    const answers = started.body.questions.map((question: { questionId: string; level: string; options: string[] }) => {
      const withinLevel = counts.get(question.level) ?? 0;
      counts.set(question.level, withinLevel + 1);
      const correctCounts: Record<string, number> = { a1: 4, a2: 3, b1: 2, b2: 4, c1: 0 };
      return { questionId: question.questionId, choice: withinLevel < correctCounts[question.level] ? "A" : "B" };
    });
    const submitted = await request(app)
      .post(`/api/placement/${started.body.placementId}/submit`)
      .set(authHeader(owner))
      .send({ answers });
    expect(submitted.status).toBe(200);
    expect(submitted.body.currentLevel).toBe("a2");
    expect(submitted.body.scores).toMatchObject({
      a1: { correct: 4, total: 4, passed: true },
      a2: { correct: 3, total: 4, passed: true },
      b1: { correct: 2, total: 4, passed: false },
    });
    expect(submitted.body.review).toHaveLength(20);
    expect(submitted.body.review[0]).toMatchObject({ correctAnswer: "A", explanationVi: expect.any(String) });
    expect((await request(app).get("/api/me").set(authHeader(owner))).body.onboarding)
      .toMatchObject({ completed: true, placementStatus: "done", currentLevel: "a2" });
    expect((await db.collection("users").doc(owner.uid).collection("attempts").get()).size).toBe(0);
    expect((await db.collection("users").doc(owner.uid).collection("progress").get()).size).toBe(0);

    const denied = await request(app).post(`/api/placement/${started.body.placementId}/submit`)
      .set(authHeader(other)).send({ answers });
    expect(denied.status).toBe(404);
  }, 30_000);

  it("accepts a 15-question placement when every level has at least three valid questions", async () => {
    const passage = placementPassage;
    setPlacementGeneratorForTests(async (prompt) => {
      const level = (prompt.match(/level (a1|a2|b1|b2|c1) only/)?.[1] ?? "a1") as "a1" | "a2" | "b1" | "b2" | "c1";
      const questions = Array.from({ length: 3 }, (_, index) => {
        const isReading = level === "b1" && index < 2;
        return {
          level,
          skill: isReading ? "reading" : index === 2 ? "vocabulary" : "grammar",
          gameType: "multiple_choice",
          prompt: `Choose the correct form ${level}-${index}: ___`,
          options: ["A", "B", "C", "D"],
          answer: "A",
          explanation: "The first option fits.",
          explanationVi: "Lựa chọn đầu tiên phù hợp.",
        };
      });
      return { passage, questions };
    });
    resetPlacementRateLimits();
    const response = await request(app).post("/api/placement/start").set(authHeader(owner)).send({});
    expect(response.status).toBe(201);
    expect(response.body.questions).toHaveLength(15);
    for (const level of ["a1", "a2", "b1", "b2", "c1"]) {
      expect(response.body.questions.filter((question: { level: string }) => question.level === level)).toHaveLength(3);
    }
    expect(response.body.questions.every((question: Record<string, unknown>) => !("answer" in question))).toBe(true);
    const counts = new Map<string, number>();
    const answers = response.body.questions.map((question: { questionId: string; level: string }) => {
      counts.set(question.level, (counts.get(question.level) ?? 0) + 1);
      return { questionId: question.questionId, choice: "A" };
    });
    const submitted = await request(app).post(`/api/placement/${response.body.placementId}/submit`).set(authHeader(owner)).send({ answers });
    expect(submitted.status).toBe(200);
    expect(submitted.body.scores.a1.total).toBe(3);
    expect(submitted.body.scores.a1.passed).toBe(true);
  }, 30_000);

  it("returns a clear retryable error when the AI response cannot be parsed or generated", async () => {
    resetPlacementRateLimits();
    setPlacementGeneratorForTests(async () => { throw new Error("mock malformed or timed out response"); });
    const response = await request(app).post("/api/placement/start").set(authHeader(owner)).send({});
    expect(response.status).toBe(503);
    expect(response.body.code).toBe("PLACEMENT_GENERATION_UNAVAILABLE");
  });

  it("returns a storage-specific code when Firestore rejects the placement document", async () => {
    resetPlacementRateLimits();
    setPlacementGeneratorForTests(async () => modelPlacement());
    const reference = db.collection("users").doc(owner.uid).collection("placements").doc();
    const setSpy = vi.spyOn(Object.getPrototypeOf(reference), "set")
      .mockRejectedValueOnce(Object.assign(new Error("emulated document write failure"), { code: 8 }));
    const response = await request(app).post("/api/placement/start").set(authHeader(owner)).send({});
    expect(response.status).toBe(503);
    expect(response.body.code).toBe("PLACEMENT_STORAGE_FAILED");
    setSpy.mockRestore();
  });

  it("returns the lowest level when A1 is below threshold and enforces three starts per hour", async () => {
    setPlacementGeneratorForTests(async () => modelPlacement());
    resetPlacementRateLimits();
    const starts = await Promise.all(Array.from({ length: 3 }, () =>
      request(app).post("/api/placement/start").set(authHeader(other)).send({}),
    ));
    expect(starts.every((response) => response.status === 201)).toBe(true);
    const fourth = await request(app).post("/api/placement/start").set(authHeader(other)).send({});
    expect(fourth.status).toBe(429);
    expect(fourth.body.code).toBe("PLACEMENT_RATE_LIMITED");
    expect(fourth.headers["retry-after"]).toBeDefined();

    const secondPlacement = starts[0].body;
    const counts = new Map<string, number>();
    const answers = secondPlacement.questions.map((question: { questionId: string; level: string }) => {
      const withinLevel = counts.get(question.level) ?? 0;
      counts.set(question.level, withinLevel + 1);
      return { questionId: question.questionId, choice: question.level === "a1" && withinLevel < 2 ? "A" : "B" };
    });
    const result = await request(app).post(`/api/placement/${secondPlacement.placementId}/submit`)
      .set(authHeader(other)).send({ answers });
    expect(result.status).toBe(200);
    expect(result.body.currentLevel).toBe("a1");
  }, 30_000);

  it("returns a retryable code when Gemini is not configured", async () => {
    const previousKey = env.geminiApiKey;
    resetPlacementRateLimits();
    env.geminiApiKey = undefined;
    try {
      const response = await request(app).post("/api/placement/start").set(authHeader(owner)).send({});
      expect(response.status).toBe(503);
      expect(response.body.code).toBe("PLACEMENT_GENERATION_UNAVAILABLE");
    } finally {
      env.geminiApiKey = previousKey;
    }
  });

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
