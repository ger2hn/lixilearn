import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { app } from "../app";
import { auth } from "../firebase";
import {
  createSession,
  deleteSession,
  getSession,
  listSessions,
  updateSessionResult,
} from "../services/sessions.service";

vi.mock("../firebase", () => ({ auth: { verifyIdToken: vi.fn() }, db: {} }));
vi.mock("../services/sessions.service", () => ({
  createSession: vi.fn(),
  deleteSession: vi.fn(),
  getSession: vi.fn(),
  listSessions: vi.fn(),
  updateSessionResult: vi.fn(),
}));

const verifyIdToken = vi.mocked(auth.verifyIdToken);
const createMock = vi.mocked(createSession);
const listMock = vi.mocked(listSessions);
const getMock = vi.mocked(getSession);
const updateMock = vi.mocked(updateSessionResult);
const deleteMock = vi.mocked(deleteSession);

const sessionDetail = {
  id: "session_1",
  source: "grammar" as const,
  mode: "practice" as const,
  gameTypes: ["multiple_choice"],
  lessonId: "present_simple",
  topic: "tenses",
  level: 1,
  title: "Present Simple",
  createdAt: "2026-12-07T00:00:00.000Z",
  completedAt: "2026-12-07T00:00:00.000Z",
  updatedAt: "2026-12-07T00:00:00.000Z",
  attemptCount: 1,
  correctCount: 1,
  total: 1,
  questions: [],
};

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

describe("/api/sessions authentication and validation", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    verifyIdToken.mockResolvedValue(decodedToken("user-1"));
    createMock.mockResolvedValue(sessionDetail);
    listMock.mockResolvedValue({ items: [], nextCursor: null });
    getMock.mockResolvedValue(sessionDetail);
    updateMock.mockResolvedValue(sessionDetail);
    deleteMock.mockResolvedValue();
  });

  it("requires authentication and validates the session body", async () => {
    expect((await request(app).get("/api/sessions")).status).toBe(401);
    const invalid = await request(app)
      .post("/api/sessions")
      .set("Authorization", "Bearer valid")
      .send({ source: "grammar", mode: "practice", gameTypes: [], title: "", questions: [] });
    expect(invalid.status).toBe(400);
    expect(createMock).not.toHaveBeenCalled();
  });

  it("routes create, paginated list, detail, result update, and delete to the authenticated uid", async () => {
    const authHeader = { Authorization: "Bearer valid" };
    const body = {
      sessionId: "session_1",
      source: "grammar",
      mode: "practice",
      gameTypes: ["multiple_choice"],
      title: "Present Simple",
      questions: [
        {
          questionId: "question_1",
          itemType: "question",
          gameType: "multiple_choice",
          prompt: "She ___ here.",
          options: ["works", "work"],
          correctAnswer: "works",
          explanation: "Third-person singular.",
          userAnswer: "works",
          correct: true,
        },
      ],
    };
    expect((await request(app).post("/api/sessions").set(authHeader).send(body)).status).toBe(201);
    expect(createMock).toHaveBeenCalledWith("user-1", expect.objectContaining({ sessionId: "session_1" }));

    const list = await request(app).get("/api/sessions?limit=10&cursor=session_0").set(authHeader);
    expect(list.status).toBe(200);
    expect(listMock).toHaveBeenCalledWith("user-1", 10, "session_0");

    expect((await request(app).get("/api/sessions/session_1").set(authHeader)).status).toBe(200);
    expect(getMock).toHaveBeenCalledWith("user-1", "session_1");

    const answers = { answers: [{ itemId: "question_1", userAnswer: "work", correct: false }] };
    expect((await request(app).put("/api/sessions/session_1/result").set(authHeader).send(answers)).status).toBe(200);
    expect(updateMock).toHaveBeenCalledWith("user-1", "session_1", answers);

    expect((await request(app).delete("/api/sessions/session_1").set(authHeader)).status).toBe(204);
    expect(deleteMock).toHaveBeenCalledWith("user-1", "session_1");
  });

  it("rejects invalid limit and cursor query values", async () => {
    const headers = { Authorization: "Bearer valid" };
    expect((await request(app).get("/api/sessions?limit=31").set(headers)).status).toBe(400);
    expect((await request(app).get("/api/sessions?cursor=bad/cursor").set(headers)).status).toBe(400);
    expect(listMock).not.toHaveBeenCalled();
  });
});
