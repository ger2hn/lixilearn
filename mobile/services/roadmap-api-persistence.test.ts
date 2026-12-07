import type { RoadmapDraft } from "./api";

jest.mock("firebase/auth", () => ({ signOut: jest.fn() }));
jest.mock("@/services/firebase", () => ({ getFirebaseAuth: jest.fn() }));

const previousMockFlag = process.env.EXPO_PUBLIC_USE_MOCK;
process.env.EXPO_PUBLIC_USE_MOCK = "true";
const { api, isMockMode } = require("./api") as typeof import("./api");
if (previousMockFlag === undefined) delete process.env.EXPO_PUBLIC_USE_MOCK;
else process.env.EXPO_PUBLIC_USE_MOCK = previousMockFlag;

describe("roadmap persistence API", () => {
  it("can read back a roadmap immediately after saving it", async () => {
    expect(isMockMode).toBe(true);
    const draft: RoadmapDraft = {
      title: `Saved from chat ${Date.now()}`,
      goal: { purpose: "daily", targetLevel: "b1" },
      currentLevel: "a1",
      source: "chat",
      steps: [{ id: "step_1", order: 1, title: "Review daily vocabulary", kind: "practice" }],
    };

    const saved = await api.createRoadmap(draft);
    const list = await api.getRoadmaps();

    expect(list.find((roadmap) => roadmap.id === saved.id)).toMatchObject({
      title: draft.title,
      status: "active",
    });
    await api.deleteRoadmap(saved.id);
  });
});
