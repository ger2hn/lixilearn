jest.mock("firebase/auth", () => ({ signOut: jest.fn() }));
jest.mock("@/services/firebase", () => ({ getFirebaseAuth: jest.fn() }));

const previousMockFlag = process.env.EXPO_PUBLIC_USE_MOCK;
process.env.EXPO_PUBLIC_USE_MOCK = "true";
const { api, isMockMode } = require("./api") as typeof import("./api");
if (previousMockFlag === undefined) delete process.env.EXPO_PUBLIC_USE_MOCK;
else process.env.EXPO_PUBLIC_USE_MOCK = previousMockFlag;

describe("placement history mock API", () => {
  it("paginates attempts and returns answer review details", async () => {
    expect(isMockMode).toBe(true);
    await api.updateOnboarding({
      completed: false,
      purpose: "daily",
      targetLevel: "b1",
      placementStatus: "none",
    });

    const placementIds: string[] = [];
    for (let attempt = 0; attempt < 3; attempt += 1) {
      const placement = await api.startPlacement();
      placementIds.push(placement.placementId);
      if (attempt === 0) {
        const inProgressPage = await api.getPlacementHistory(1);
        expect(inProgressPage.items[0]).toMatchObject({ id: placement.placementId, status: "in_progress" });
        const unanswered = await api.getPlacement(placement.placementId);
        expect(unanswered.questions[0].correctAnswer).toBeUndefined();
      }
      const answers = placement.questions.map((question) => ({ questionId: question.questionId, choice: "" }));
      await api.submitPlacement(placement.placementId, answers);
    }

    const firstPage = await api.getPlacementHistory(1);
    expect(firstPage.items).toHaveLength(1);
    expect(firstPage.items[0].id).toBe(placementIds[2]);
    expect(firstPage.nextCursor).toBe(placementIds[2]);
    const secondPage = await api.getPlacementHistory(1, firstPage.nextCursor ?? undefined);
    expect(secondPage.items[0].id).toBe(placementIds[1]);

    const detail = await api.getPlacement(firstPage.items[0].id);
    expect(detail.status).toBe("done");
    expect(detail.questions).toHaveLength(20);
    expect(detail.questions[0]).toEqual(expect.objectContaining({
      userAnswer: "",
      correct: false,
      explanationVi: expect.any(String),
    }));
    expect(detail.questions[0].correctAnswer).toBeTruthy();
  });
});
