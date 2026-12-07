import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { app } from "../app";
import { auth } from "../firebase";
import { resetPracticeRateLimits } from "../services/practice-rate-limit";
import { generatePracticeSet } from "../services/practice.service";
import { getPracticeProgress } from "../services/practice-progress";

vi.mock("../firebase", () => ({
  auth: { verifyIdToken: vi.fn() },
  db: {
    collection: () => ({ doc: () => ({ collection: () => ({ doc: () => ({ set: vi.fn().mockResolvedValue(undefined) }) }) }) }),
  },
}));

vi.mock("../services/practice.service", () => ({
  generatePracticeSet: vi.fn(),
}));
vi.mock("../services/practice-progress", () => ({
  getPracticeProgress: vi.fn(),
}));

const verifyIdToken = vi.mocked(auth.verifyIdToken);
const generateMock = vi.mocked(generatePracticeSet);
const progressMock = vi.mocked(getPracticeProgress);

function decodedToken(uid: string) {
  return {
    aud: "demo-lixilearn",
    auth_time: 1,
    exp: 3600,
    firebase: { identities: {}, sign_in_provider: "custom" },
    iat: 1,
    iss: "https://securetoken.google.com/demo-lixilearn",
    sub: uid,
    uid,
  } satisfies Awaited<ReturnType<typeof auth.verifyIdToken>>;
}

describe("POST /api/practice/generate validation and rate limit", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resetPracticeRateLimits();
    generateMock.mockResolvedValue({
      generatedBy: "fallback",
      lessonIds: ["present_simple"],
      passages: [],
      questions: [],
    });
    progressMock.mockResolvedValue([]);
  });

  it("returns only the authenticated user's topic progress", async () => {
    verifyIdToken.mockResolvedValue(decodedToken("user-1"));
    progressMock.mockResolvedValue([{
      topicId: "present_simple",
      levelsCompleted: [1],
      bestScorePerLevel: { 1: 0.9 },
      nextLevelAvailable: 2,
    }]);
    const response = await request(app)
      .get("/api/practice/progress")
      .set("Authorization", "Bearer valid");
    expect(response.status).toBe(200);
    expect(response.body[0]).toMatchObject({ topicId: "present_simple", nextLevelAvailable: 2 });
    expect(progressMock).toHaveBeenCalledWith("user-1");
  });

  it("rejects unauthenticated requests", async () => {
    const response = await request(app).post("/api/practice/generate").send({
      source: "weak",
      count: 3,
      gameTypes: ["multiple_choice"],
    });
    expect(response.status).toBe(401);
    expect(generateMock).not.toHaveBeenCalled();
  });

  it("rejects invalid payloads with 400", async () => {
    verifyIdToken.mockResolvedValue(decodedToken("user-1"));
    const post = (body: Record<string, unknown>) =>
      request(app)
        .post("/api/practice/generate")
        .set("Authorization", "Bearer valid")
        .send(body);

    expect(
      (await post({ source: "weak", count: 0, gameTypes: ["multiple_choice"] }))
        .status,
    ).toBe(400);
    expect(
      (await post({ source: "weak", count: 11, gameTypes: ["multiple_choice"] }))
        .status,
    ).toBe(400);
    expect(
      (await post({ source: "topic", lessonId: "present_simple", level: 5, count: 2, gameTypes: ["multiple_choice"] }))
        .status,
    ).toBe(400);
    expect(
      (await post({ source: "weak", level: 2, count: 2, gameTypes: ["multiple_choice"] }))
        .status,
    ).toBe(400);
    expect(
      (await post({ source: "topic", count: 2, gameTypes: ["multiple_choice"] }))
        .status,
    ).toBe(400);
    expect(
      (
        await post({
          source: "saved",
          savedItems: [],
          count: 2,
          gameTypes: ["multiple_choice"],
        })
      ).status,
    ).toBe(400);
    expect(
      (
        await post({
          source: "weak",
          count: 2,
          gameTypes: ["multiple_choice", "multiple_choice"],
        })
      ).status,
    ).toBe(400);
    expect(
      (
        await post({
          source: "weak",
          count: 2,
          gameTypes: ["multiple_choice"],
          extraField: "nope",
        })
      ).status,
    ).toBe(400);
    expect(
      (
        await post({
          source: "weak",
          count: 2,
          gameTypes: ["multiple_choice"],
          lessonId: "a".repeat(17_000),
        })
      ).status,
    ).toBe(400);
    expect(generateMock).not.toHaveBeenCalled();
  });

  it("allows six generations per uid per minute and reports the retry delay", async () => {
    verifyIdToken.mockImplementation(async (token) =>
      decodedToken(token === "u2" ? "user-2" : "user-1"),
    );
    const payload = {
      source: "mixed",
      savedItems: [{ kind: "tense", id: "present_simple" }],
      count: 4,
      gameTypes: ["multiple_choice", "reading"],
    };

    for (let i = 0; i < 6; i += 1) {
      const ok = await request(app)
        .post("/api/practice/generate")
        .set("Authorization", "Bearer u1")
        .send(payload);
      expect(ok.status).toBe(200);
    }

    const limited = await request(app)
      .post("/api/practice/generate")
      .set("Authorization", "Bearer u1")
      .send(payload);
    expect(limited.status).toBe(429);
    expect(limited.body).toMatchObject({
      code: "PRACTICE_RATE_LIMITED",
      retryAfterSeconds: expect.any(Number),
    });
    expect(Number(limited.headers["retry-after"])).toBeGreaterThan(0);

    const otherUser = await request(app)
      .post("/api/practice/generate")
      .set("Authorization", "Bearer u2")
      .send(payload);
    expect(otherUser.status).toBe(200);
  });
});
