import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { auth } from "../firebase";
import { app } from "../app";
import { getOrCreateMe, updateMe } from "../services/me.service";

vi.mock("../firebase", () => ({
  auth: { verifyIdToken: vi.fn() },
  db: {},
}));

vi.mock("../services/me.service", () => ({
  getOrCreateMe: vi.fn(),
  updateMe: vi.fn(),
}));

const verifyIdToken = vi.mocked(auth.verifyIdToken);
const getMe = vi.mocked(getOrCreateMe);
const putMe = vi.mocked(updateMe);

function decodedToken(uid: string, name?: string) {
  return {
    aud: "demo-lixilearn",
    auth_time: 1,
    exp: 3600,
    firebase: { identities: {}, sign_in_provider: "custom" },
    iat: 1,
    iss: "https://securetoken.google.com/demo-lixilearn",
    sub: uid,
    uid,
    name,
  } satisfies Awaited<ReturnType<typeof auth.verifyIdToken>>;
}

describe("/api/me authentication and profile", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("rejects requests without a bearer token", async () => {
    const response = await request(app).get("/api/me");

    expect(response.status).toBe(401);
    expect(getMe).not.toHaveBeenCalled();
  });

  it("rejects an invalid Firebase ID token", async () => {
    verifyIdToken.mockRejectedValueOnce(new Error("invalid token"));

    const response = await request(app)
      .get("/api/me")
      .set("Authorization", "Bearer invalid");

    expect(response.status).toBe(401);
    expect(getMe).not.toHaveBeenCalled();
  });

  it("uses the verified uid to get or create the profile", async () => {
    verifyIdToken.mockResolvedValueOnce(decodedToken("user-1", "Learner"));
    getMe.mockResolvedValueOnce({ uid: "user-1", role: "user" });

    const response = await request(app)
      .get("/api/me")
      .set("Authorization", "Bearer valid");

    expect(response.status).toBe(200);
    expect(getMe).toHaveBeenCalledWith("user-1", "Learner");
  });

  it("validates consent updates before writing", async () => {
    verifyIdToken.mockResolvedValueOnce(decodedToken("user-1"));

    const response = await request(app)
      .put("/api/me")
      .set("Authorization", "Bearer valid")
      .send({ displayName: " ", consentData: "yes" });

    expect(response.status).toBe(400);
    expect(putMe).not.toHaveBeenCalled();
  });

  it("updates the profile for the authenticated user", async () => {
    verifyIdToken.mockResolvedValueOnce(decodedToken("user-1"));
    putMe.mockResolvedValueOnce({ uid: "user-1", consentData: true });

    const response = await request(app)
      .put("/api/me")
      .set("Authorization", "Bearer valid")
      .send({ displayName: "Learner", consentData: true });

    expect(response.status).toBe(200);
    expect(putMe).toHaveBeenCalledWith("user-1", {
      displayName: "Learner",
      consentData: true,
    });
  });
});
