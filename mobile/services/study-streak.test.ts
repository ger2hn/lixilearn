const mockAuth = { currentUser: { uid: "uid-a" } };

jest.mock("@/services/firebase", () => ({ getFirebaseAuth: () => mockAuth }));
jest.mock("firebase/auth", () => ({ signOut: jest.fn() }));

describe("study streak mock API", () => {
  let api: typeof import("./api").api;
  beforeAll(() => {
    process.env.EXPO_PUBLIC_USE_MOCK = "true";
    jest.resetModules();
    ({ api } = require("./api") as typeof import("./api"));
  });

  it("keeps completion separate for each UID and makes repeat completion idempotent", async () => {
    const offset = new Date().getTimezoneOffset();
    const localDate = new Date(Date.now() - offset * 60_000).toISOString().slice(0, 10);
    expect((await api.getStudyStreak(offset)).completedToday).toBe(false);
    const first = await api.completeStudyDay(localDate, offset);
    expect(first.completedToday).toBe(true);
    expect(first.currentStreak).toBe(1);
    expect((await api.completeStudyDay(localDate, offset)).completedDates).toEqual([localDate]);

    mockAuth.currentUser = { uid: "uid-b" };
    expect((await api.getStudyStreak(offset)).completedToday).toBe(false);
    mockAuth.currentUser = { uid: "uid-a" };
    expect((await api.getStudyStreak(offset)).completedToday).toBe(true);
  });

  it("rejects an invalid day without changing the saved state", async () => {
    const offset = new Date().getTimezoneOffset();
    const localDate = new Date(Date.now() - offset * 60_000).toISOString().slice(0, 10);
    mockAuth.currentUser = { uid: "uid-c" };
    await expect(api.completeStudyDay("2000-01-01", offset)).rejects.toThrow();
    expect((await api.getStudyStreak(offset)).completedToday).toBe(false);
    expect((await api.completeStudyDay(localDate, offset)).completedToday).toBe(true);
  });

  it("keeps yesterday's streak for one day and resets it after a missed day", async () => {
    jest.useFakeTimers().setSystemTime(new Date("2026-12-11T12:00:00.000Z"));
    try {
      mockAuth.currentUser = { uid: "uid-date-boundary" };
      const first = await api.getStudyStreak(0);
      await api.completeStudyDay(first.today, 0);
      jest.setSystemTime(new Date("2026-12-12T12:00:00.000Z"));
      expect((await api.getStudyStreak(0)).currentStreak).toBe(1);
      jest.setSystemTime(new Date("2026-12-13T12:00:00.000Z"));
      expect((await api.getStudyStreak(0)).currentStreak).toBe(0);
    } finally { jest.useRealTimers(); }
  });
});
