import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { app } from "../app";
import { auth } from "../firebase";
import { createRoadmap, generateRoadmapDraft, getRoadmap, listRoadmaps, updateRoadmap, updateRoadmapStep, deleteRoadmap } from "../services/roadmaps.service";

vi.mock("../firebase", () => ({ auth: { verifyIdToken: vi.fn() }, db: {} }));
vi.mock("../services/roadmaps.service", () => ({
  createRoadmap: vi.fn(), deleteRoadmap: vi.fn(), generateRoadmapDraft: vi.fn(),
  getRoadmap: vi.fn(), listRoadmaps: vi.fn(), updateRoadmap: vi.fn(), updateRoadmapStep: vi.fn(),
}));

const verifyIdToken = vi.mocked(auth.verifyIdToken);
const createMock = vi.mocked(createRoadmap);
const generateMock = vi.mocked(generateRoadmapDraft);
const getMock = vi.mocked(getRoadmap);
const listMock = vi.mocked(listRoadmaps);
const updateMock = vi.mocked(updateRoadmap);
const updateStepMock = vi.mocked(updateRoadmapStep);
const deleteMock = vi.mocked(deleteRoadmap);

function token(uid: string) {
  return {
    aud: "demo-lixilearn", auth_time: 1, exp: 3600,
    firebase: { identities: {}, sign_in_provider: "custom" }, iat: 1,
    iss: "https://securetoken.google.com/demo-lixilearn", sub: uid, uid,
  } satisfies Awaited<ReturnType<typeof auth.verifyIdToken>>;
}

describe("/api/roadmaps", () => {
  beforeEach(() => vi.clearAllMocks());

  it("validates roadmap generation input and serves a draft", async () => {
    verifyIdToken.mockResolvedValueOnce(token("user-1"));
    generateMock.mockResolvedValueOnce({
      draft: {
        title: "Plan", goal: { purpose: "daily", targetLevel: "b1" },
        currentLevel: "a1", source: "manual", steps: [],
      },
      generatedBy: "template",
    });
    const response = await request(app).post("/api/roadmap/generate")
      .set("Authorization", "Bearer valid")
      .send({ source: "manual", targetLevel: "b1", purpose: "daily", vocabTopics: [] });
    expect(response.status).toBe(200);
    expect(generateMock).toHaveBeenCalledWith({ source: "manual", targetLevel: "b1", purpose: "daily", vocabTopics: [] });
  });

  it("rejects a draft with more than 40 steps", async () => {
    verifyIdToken.mockResolvedValueOnce(token("user-1"));
    const steps = Array.from({ length: 41 }, (_, index) => ({
      id: `s_${index}`, order: index + 1, title: "Practice", kind: "custom", done: false,
    }));
    const response = await request(app).post("/api/roadmaps")
      .set("Authorization", "Bearer valid")
      .send({ title: "Plan", goal: { purpose: "daily", targetLevel: "b1" }, currentLevel: "a1", source: "manual", steps });
    expect(response.status).toBe(400);
    expect(createMock).not.toHaveBeenCalled();
  });

  it("routes CRUD and step updates to the authenticated uid", async () => {
    verifyIdToken.mockResolvedValue(token("user-1"));
    createMock.mockResolvedValue({ id: "plan_1" });
    listMock.mockResolvedValue([]);
    getMock.mockResolvedValue({ id: "plan_1" });
    updateMock.mockResolvedValue({ id: "plan_1" });
    updateStepMock.mockResolvedValue({ id: "plan_1" });
    deleteMock.mockResolvedValue();
    const authHeader = { Authorization: "Bearer valid" };
    const body = {
      title: "Plan", goal: { purpose: "daily", targetLevel: "b1" }, currentLevel: "a1", source: "manual",
      steps: [{ id: "step_01", order: 1, title: "Practice", kind: "custom", done: false }],
    };
    expect((await request(app).post("/api/roadmaps").set(authHeader).send(body)).status).toBe(201);
    expect((await request(app).get("/api/roadmaps").set(authHeader)).status).toBe(200);
    expect((await request(app).get("/api/roadmaps/plan_1").set(authHeader)).status).toBe(200);
    expect((await request(app).put("/api/roadmaps/plan_1/steps/step_01").set(authHeader).send({ done: true })).status).toBe(200);
    expect((await request(app).put("/api/roadmaps/plan_1").set(authHeader).send({ status: "active" })).status).toBe(200);
    expect((await request(app).delete("/api/roadmaps/plan_1").set(authHeader)).status).toBe(204);
    expect(createMock).toHaveBeenCalledWith("user-1", expect.objectContaining({ title: "Plan" }));
    expect(updateStepMock).toHaveBeenCalledWith("user-1", "plan_1", "step_01", true);
    expect(updateMock).toHaveBeenCalledWith("user-1", "plan_1", { status: "active" });
    expect(deleteMock).toHaveBeenCalledWith("user-1", "plan_1");
  });
});
