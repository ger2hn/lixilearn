import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { app } from "../app";
import { auth } from "../firebase";
import { getAttemptHistory } from "../services/history.service";

vi.mock("../firebase", () => ({
  auth: { verifyIdToken: vi.fn() },
  db: {},
}));

vi.mock("../services/history.service", () => ({
  getAttemptHistory: vi.fn(),
}));

const verifyIdToken = vi.mocked(auth.verifyIdToken);
const historyMock = vi.mocked(getAttemptHistory);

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

describe("GET /api/history validation and auth", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    historyMock.mockResolvedValue({
      items: [],
      summary: { attemptCount: 0, correctCount: 0, correctRate: 0, byDay: [] },
      nextCursor: null,
    });
  });

  it("rejects unauthenticated requests", async () => {
    const response = await request(app).get("/api/history");
    expect(response.status).toBe(401);
    expect(historyMock).not.toHaveBeenCalled();
  });

  it("validates limit and cursor parameters", async () => {
    verifyIdToken.mockResolvedValue(decodedToken("user-1"));

    expect(
      (
        await request(app)
          .get("/api/history?limit=0")
          .set("Authorization", "Bearer valid")
      ).status,
    ).toBe(400);
    expect(
      (
        await request(app)
          .get("/api/history?limit=51")
          .set("Authorization", "Bearer valid")
      ).status,
    ).toBe(400);
    expect(
      (
        await request(app)
          .get("/api/history?cursor=bad/cursor")
          .set("Authorization", "Bearer valid")
      ).status,
    ).toBe(400);
    expect(historyMock).not.toHaveBeenCalled();
  });

  it("passes authenticated uid, limit, and cursor to history service", async () => {
    verifyIdToken.mockResolvedValueOnce(decodedToken("user-1"));

    const response = await request(app)
      .get("/api/history?limit=15&cursor=attempt_15")
      .set("Authorization", "Bearer valid");

    expect(response.status).toBe(200);
    expect(historyMock).toHaveBeenCalledWith("user-1", 15, "attempt_15");
  });
});
