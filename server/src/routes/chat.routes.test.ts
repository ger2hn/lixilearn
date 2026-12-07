import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { app } from "../app";
import { auth } from "../firebase";
import { generateChatReply } from "../services/gemini.service";
import { generateRoadmapDraft } from "../services/roadmaps.service";

vi.mock("../firebase", () => {
  const messages = { doc: () => ({ set: vi.fn() }) };
  const chats = { doc: () => ({ collection: () => messages }) };
  const db = {
    collection: () => ({ doc: () => ({ collection: () => chats }) }),
    batch: () => ({ set: vi.fn(), commit: vi.fn().mockResolvedValue(undefined) }),
  };
  return { auth: { verifyIdToken: vi.fn() }, db };
});
vi.mock("../services/gemini.service", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../services/gemini.service")>()),
  generateChatReply: vi.fn(),
}));
vi.mock("../services/roadmaps.service", () => ({ generateRoadmapDraft: vi.fn() }));

const verifyIdToken = vi.mocked(auth.verifyIdToken);
const chatMock = vi.mocked(generateChatReply);
const roadmapMock = vi.mocked(generateRoadmapDraft);

function token() {
  return {
    aud: "demo-lixilearn", auth_time: 1, exp: 3600,
    firebase: { identities: {}, sign_in_provider: "custom" }, iat: 1,
    iss: "https://securetoken.google.com/demo-lixilearn", sub: "user-1", uid: "user-1",
  } satisfies Awaited<ReturnType<typeof auth.verifyIdToken>>;
}

describe("/api/chat", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    verifyIdToken.mockResolvedValue(token());
  });

  it("preserves normal chat behavior without a roadmap intent", async () => {
    chatMock.mockResolvedValueOnce("Keep practising.");
    const response = await request(app).post("/api/chat")
      .set("Authorization", "Bearer valid")
      .send({ message: "Help me practise." });
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ reply: "Keep practising." });
    expect(roadmapMock).not.toHaveBeenCalled();
  });

  it("returns a roadmap draft for the roadmap intent", async () => {
    roadmapMock.mockResolvedValueOnce({
      draft: {
        title: "Plan", goal: { purpose: "daily", targetLevel: "b1" },
        currentLevel: "a1", source: "chat", steps: [],
      },
      generatedBy: "template",
    });
    const response = await request(app).post("/api/chat")
      .set("Authorization", "Bearer valid")
      .send({
        message: "Create a roadmap for me.",
        intent: "roadmap",
        currentLevel: "a1",
        targetLevel: "b1",
        purpose: "daily",
        vocabTopics: [{ id: "travel", name: "Travel", level: 1 }],
      });
    expect(response.status).toBe(200);
    expect(response.body.roadmapDraft.generatedBy).toBe("template");
    expect(roadmapMock).toHaveBeenCalledWith(expect.objectContaining({
      source: "chat", currentLevel: "a1", targetLevel: "b1", purpose: "daily",
    }));
  });

  it("rejects roadmap fields without the explicit intent", async () => {
    const response = await request(app).post("/api/chat")
      .set("Authorization", "Bearer valid")
      .send({ message: "Help me.", targetLevel: "b1", purpose: "daily", vocabTopics: [] });
    expect(response.status).toBe(400);
    expect(chatMock).not.toHaveBeenCalled();
  });
});
