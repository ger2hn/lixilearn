import type { PlacementQuestion, PlacementResult, UserProfile } from "@/services/api";
import type { VocabularyWord } from "@/types/vocabulary";
import { buildVocabularyTopics, getPostAuthDestination, getPlacementStartErrorMessage, isOnboardingComplete, isPlacementQuestionCountValid, resolveAuthRouteRedirect, resolveOnboardingDestination, shouldBlockProtectedNavigator, shouldRunRouteRedirect, shouldStartOnboardingCheck, summarizePlacementResult } from "@/services/onboarding";

describe("onboarding helpers", () => {
  it.each([
    ["registered", "/onboarding"],
    ["complete", "/(tabs)"],
    ["incomplete", "/onboarding"],
    ["loading", "loading"],
    ["error", "retry"],
  ] as const)("resolves %s to %s", (state, destination) => {
    expect(resolveOnboardingDestination(state)).toBe(destination);
  });
  it.each([
    ["registered", false],
    ["complete", false],
    ["incomplete", false],
    ["loading", true],
    ["error", true],
  ] as const)("only blocks the navigator while %s profile data is unavailable", (state, blocked) => {
    expect(shouldBlockProtectedNavigator(resolveOnboardingDestination(state))).toBe(blocked);
  });
  it("only skips onboarding when the saved profile is completed", () => {
    expect(isOnboardingComplete(null)).toBe(false);
    expect(isOnboardingComplete({} as UserProfile)).toBe(false);
    expect(isOnboardingComplete({ onboarding: { completed: false } } as UserProfile)).toBe(false);
    expect(isOnboardingComplete({ onboarding: { completed: true } } as UserProfile)).toBe(true);
  });

  it("only redirects when the destination changes and the current route has not reached it", () => {
    expect(shouldRunRouteRedirect("(tabs)", "onboarding", null)).toBe(true);
    expect(shouldRunRouteRedirect("(tabs)", "onboarding", "onboarding")).toBe(false);
    expect(shouldRunRouteRedirect("onboarding", "onboarding", null)).toBe(false);
    expect(shouldRunRouteRedirect("onboarding", "(tabs)", "onboarding")).toBe(true);
  });
  it("keeps the navigator mounted while /me refreshes after skip or placement completion", () => {
    const flows = [
      { name: "registered account", state: "registered", route: "(tabs)", refreshed: "incomplete" },
      { name: "completed onboarding", state: "complete", route: "(tabs)", refreshed: "complete" },
      { name: "skipped placement", state: "incomplete", route: "(tabs)", refreshed: "complete" },
      { name: "completed placement", state: "incomplete", route: "(tabs)", refreshed: "complete" },
      { name: "/me error", state: "error", route: "(tabs)", refreshed: "error" },
      { name: "signed out", state: "complete", route: "(auth)/login", refreshed: "complete" },
    ] as const;

    for (const flow of flows) {
      const signedOut = flow.route === "(auth)/login";
      const blocked = !signedOut && shouldBlockProtectedNavigator(resolveOnboardingDestination(flow.state));
      expect(blocked).toBe(flow.state === "error");
      const redirectAfterProfileLoad =
        resolveOnboardingDestination(flow.refreshed) === "/onboarding" &&
        shouldRunRouteRedirect(flow.route, "onboarding", null);
      expect(redirectAfterProfileLoad).toBe(flow.name === "registered account");
      if (flow.name === "skipped placement" || flow.name === "completed placement") {
        expect(shouldStartOnboardingCheck("same-user", "same-user")).toBe(false);
      }
      expect(shouldBlockProtectedNavigator(resolveOnboardingDestination(flow.refreshed))).toBe(
        flow.refreshed === "error",
      );
    }
  });
  it("starts a fresh onboarding gate only when the authenticated UID changes", () => {
    expect(shouldStartOnboardingCheck("new-user", null)).toBe(true);
    expect(shouldStartOnboardingCheck("same-user", "same-user")).toBe(false);
    expect(shouldStartOnboardingCheck("second-user", "same-user")).toBe(true);
    expect(shouldStartOnboardingCheck("same-user", null)).toBe(true);
  });
  it.each([
    ["new account", false, "/onboarding", "onboarding"],
    ["existing completed account", true, "/(tabs)", "(tabs)"],
    ["existing incomplete account", false, "/onboarding", "onboarding"],
  ] as const)("routes %s exactly once after /me resolves", (_name, completed, target, targetRoute) => {
    expect(getPostAuthDestination({ onboarding: { completed } } as UserProfile)).toBe(target);
    let route = "(auth)/login";
    let lastTarget: string | null = null;
    let navigationCount = 0;
    for (let render = 0; render < 3; render += 1) {
      if (shouldRunRouteRedirect(route, targetRoute, lastTarget)) {
        navigationCount += 1;
        lastTarget = targetRoute;
        route = targetRoute;
      }
    }
    expect(navigationCount).toBe(1);
  });
  it("routes signed-out users to login once and signed-in auth routes through the profile resolver", () => {
    expect(resolveAuthRouteRedirect(false, false, false)).toBe("/(auth)/login");
    expect(resolveAuthRouteRedirect(false, true, true)).toBeNull();
    expect(resolveAuthRouteRedirect(false, true, false)).toBeNull();
    expect(resolveAuthRouteRedirect(true, false, true)).toBe("/(tabs)");

    let route = "(tabs)";
    let lastTarget: string | null = null;
    let navigationCount = 0;
    const signOutTarget = resolveAuthRouteRedirect(false, false, false);
    for (let render = 0; render < 3; render += 1) {
      if (signOutTarget && shouldRunRouteRedirect(route, signOutTarget.slice(1), lastTarget)) {
        navigationCount += 1;
        lastTarget = signOutTarget.slice(1);
        route = lastTarget;
      }
    }
    expect(navigationCount).toBe(1);
    expect(route).toBe("(auth)/login");
  });
  it("keeps skip and completed placement navigation one-way and accepts only the 20-question bank", () => {
    let pendingRedirect: string | null = null;
    expect(shouldRunRouteRedirect("(tabs)", "onboarding", pendingRedirect)).toBe(true);
    pendingRedirect = "onboarding";
    expect(shouldRunRouteRedirect("(tabs)", "onboarding", pendingRedirect)).toBe(false);
    expect(shouldRunRouteRedirect("onboarding", "(tabs)", pendingRedirect)).toBe(true);
    expect(isPlacementQuestionCountValid(20)).toBe(true);
    expect(isPlacementQuestionCountValid(19)).toBe(false);
  });
  it("shows Vietnamese bank, rate-limit, and storage errors without mentioning AI generation", () => {
    expect(getPlacementStartErrorMessage("PLACEMENT_BANK_UNAVAILABLE")).toContain("Ngân hàng");
    expect(getPlacementStartErrorMessage("PLACEMENT_RATE_LIMITED")).toContain("lượt");
    expect(getPlacementStartErrorMessage("PLACEMENT_STORAGE_FAILED")).toContain("lưu");
    expect(getPlacementStartErrorMessage("UNKNOWN")).toBeUndefined();
  });

  it("builds bounded vocabulary topic refs grouped by letter and assigned level", () => {
    const words = [
      { id: "apple_noun", word: "apple", level: 1 },
      { id: "able_adjective", word: "able", level: 2 },
      { id: "zebra_noun", word: "zebra", level: 1 },
      ...Array.from({ length: 26 * 4 }, (_, index) => ({
        id: `catalog_${index}`,
        word: `${String.fromCharCode(97 + Math.floor(index / 4))}word${index}`,
        level: ((index % 4) + 1) as 1 | 2 | 3 | 4,
      })),
    ] as VocabularyWord[];
    const topics = buildVocabularyTopics(words);
    expect(topics).toEqual(expect.arrayContaining([
      { id: "vocab_a_level_1", name: "Từ vựng chữ A · cấp 1", level: 1 },
      { id: "vocab_a_level_2", name: "Từ vựng chữ A · cấp 2", level: 2 },
      { id: "vocab_z_level_1", name: "Từ vựng chữ Z · cấp 1", level: 1 },
    ]));
    expect(topics).toHaveLength(104);
    expect(topics.length).toBeLessThanOrEqual(200);
  });

  it("formats placement scores and keeps only wrong answers with Vietnamese explanations", () => {
    const result: PlacementResult = {
      currentLevel: "a2",
      scores: {
        a1: { correct: 4, total: 4, passed: true },
        a2: { correct: 3, total: 4, passed: true },
        b1: { correct: 2, total: 4, passed: false },
        b2: { correct: 0, total: 4, passed: false },
        c1: { correct: 0, total: 4, passed: false },
      },
      review: [
        { questionId: "pb_a1_01", choice: "wrong", correctAnswer: "right", correct: false, explanationVi: "Giải thích tiếng Việt." },
        { questionId: "pb_a1_02", choice: "yes", correctAnswer: "yes", correct: true, explanationVi: "Đúng." },
      ],
    };
    const questions = [
      { questionId: "pb_a1_01", prompt: "Prompt 1" },
      { questionId: "pb_a1_02", prompt: "Prompt 2" },
    ] as PlacementQuestion[];
    const summary = summarizePlacementResult(result, questions, { purpose: "daily", targetLevel: "b1" });
    expect(summary.levelLabel).toBe("A2");
    expect(summary.scoreRows).toHaveLength(5);
    expect(summary.incorrect).toEqual([{ prompt: "Prompt 1", correctAnswer: "right", explanationVi: "Giải thích tiếng Việt." }]);
    expect(summary.roadmapInput).toEqual({ purpose: "daily", targetLevel: "b1", currentLevel: "a2" });
  });
});
