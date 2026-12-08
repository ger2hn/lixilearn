import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { app } from "../app";
import { auth } from "../firebase";
import { resetPlacementRateLimits } from "../services/placement-rate-limit";
import { getPlacement, listPlacements, startPlacement, submitPlacement } from "../services/placement.service";

vi.mock("../firebase", () => ({ auth: { verifyIdToken: vi.fn() }, db: {} }));
vi.mock("../services/placement.service", () => ({
  startPlacement: vi.fn(),
  submitPlacement: vi.fn(),
  getPlacement: vi.fn(),
  listPlacements: vi.fn(),
}));

const verifyIdToken = vi.mocked(auth.verifyIdToken);
const startMock = vi.mocked(startPlacement);
const submitMock = vi.mocked(submitPlacement);
const getMock = vi.mocked(getPlacement);
const listMock = vi.mocked(listPlacements);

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

describe("/api/placement", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resetPlacementRateLimits();
    verifyIdToken.mockResolvedValue(decodedToken("learner-1"));
  });

  it("requires authentication for start", async () => {
    expect((await request(app).post("/api/placement/start").send({})).status).toBe(401);
  });

  it("starts a placement for the authenticated uid", async () => {
    startMock.mockResolvedValueOnce({ placementId: "placement-1", questions: [] });
    const response = await request(app)
      .post("/api/placement/start")
      .set("Authorization", "Bearer valid")
      .send({});
    expect(response.status).toBe(201);
    expect(startMock).toHaveBeenCalledWith("learner-1");
  });

  it("rejects malformed submissions before grading", async () => {
    const response = await request(app)
      .post("/api/placement/placement-1/submit")
      .set("Authorization", "Bearer valid")
      .send({ answers: [{ questionId: "pb_a1_01", choice: "A" }] });
    expect(response.status).toBe(400);
    expect(submitMock).not.toHaveBeenCalled();
  });

  it("submits all answers to the authenticated uid", async () => {
    const answers = Array.from({ length: 20 }, (_, index) => ({
      questionId: `pb_${["a1", "a2", "b1", "b2", "c1"][Math.floor(index / 4)]}_${String(index % 4 + 1).padStart(2, "0")}`,
      choice: "A",
    }));
    submitMock.mockResolvedValueOnce({
      scores: { a1: { correct: 4, total: 4, passed: true } } as never,
      currentLevel: "a1",
      review: [],
    });
    const response = await request(app)
      .post("/api/placement/placement-1/submit")
      .set("Authorization", "Bearer valid")
      .send({ answers });
    expect(response.status).toBe(200);
    expect(submitMock).toHaveBeenCalledWith("learner-1", "placement-1", answers);
  });

  it("lists and reads only the authenticated user's placement data", async () => {
    listMock.mockResolvedValueOnce({ items: [], nextCursor: null });
    getMock.mockResolvedValueOnce({} as never);
    expect((await request(app).get("/api/placement?limit=10").set("Authorization", "Bearer valid")).status).toBe(200);
    expect(listMock).toHaveBeenCalledWith("learner-1", 10, undefined);
    expect((await request(app).get("/api/placement/placement-1").set("Authorization", "Bearer valid")).status).toBe(200);
    expect(getMock).toHaveBeenCalledWith("learner-1", "placement-1");
  });
});
