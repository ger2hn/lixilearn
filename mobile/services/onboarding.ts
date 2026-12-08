import { strings } from "@/constants/strings";
import type { PlacementQuestion, PlacementResult, RoadmapDraft, UserProfile, VocabularyTopicRef } from "@/services/api";
import type { VocabularyWord } from "@/types/vocabulary";

export const isOnboardingComplete = (profile: UserProfile | null | undefined): boolean =>
  profile?.onboarding?.completed === true;

export type OnboardingGateState = "registered" | "loading" | "error" | "complete" | "incomplete";
export type OnboardingDestination = "loading" | "retry" | "/onboarding" | "/(tabs)";
export type PostAuthDestination = "/onboarding" | "/(tabs)";

export function getPostAuthDestination(profile: UserProfile | null | undefined): PostAuthDestination {
  return isOnboardingComplete(profile) ? "/(tabs)" : "/onboarding";
}

export function resolveAuthRouteRedirect(
  isMockMode: boolean,
  hasAuthUser: boolean,
  isAuthRoute: boolean,
): "/(tabs)" | "/(auth)/login" | null {
  if (isMockMode && isAuthRoute) return "/(tabs)";
  if (!isMockMode && !hasAuthUser && !isAuthRoute) return "/(auth)/login";
  return null;
}

export function shouldRunRouteRedirect(
  currentRoute: string,
  targetRoute: string,
  lastRedirect: string | null,
): boolean {
  return currentRoute !== targetRoute && lastRedirect !== targetRoute;
}

export function isPlacementQuestionCountValid(count: number): boolean {
  return count === 20;
}

export function getPlacementStartErrorMessage(code?: string): string | undefined {
  if (code === "PLACEMENT_BANK_UNAVAILABLE") return strings.onboarding.placementUnavailable;
  if (code === "PLACEMENT_RATE_LIMITED") return strings.onboarding.placementRateLimited;
  if (code === "PLACEMENT_STORAGE_FAILED") return strings.onboarding.placementStorageFailed;
  return undefined;
}

export function resolveOnboardingDestination(state: OnboardingGateState): OnboardingDestination {
  if (state === "loading") return "loading";
  if (state === "error") return "retry";
  if (state === "registered" || state === "incomplete") return "/onboarding";
  return "/(tabs)";
}

export function shouldBlockProtectedNavigator(destination: OnboardingDestination): boolean {
  return destination === "loading" || destination === "retry";
}

export function shouldStartOnboardingCheck(uid: string, checkedUid: string | null): boolean {
  return uid !== checkedUid;
}

export function buildVocabularyTopics(words: readonly VocabularyWord[]): VocabularyTopicRef[] {
  const groups = new Map<string, { letter: string; level: 1 | 2 | 3 | 4 }>();
  for (const word of words) {
    const letter = word.word.charAt(0).toLowerCase();
    const id = `vocab_${letter}_level_${word.level}`;
    groups.set(id, { letter, level: word.level });
  }
  return [...groups.entries()].sort(([left], [right]) => left.localeCompare(right)).map(([id, group]) => ({
    id,
    name: strings.onboarding.vocabularyTopic(group.letter.toUpperCase(), group.level),
    level: group.level,
  }));
}

export interface PlacementSummary {
  levelLabel: string;
  scoreRows: Array<{ level: string; correct: number; total: number; passed: boolean }>;
  incorrect: Array<{ prompt: string; correctAnswer: string; explanationVi: string }>;
  roadmapInput: RoadmapDraft["goal"] & { currentLevel: PlacementResult["currentLevel"] };
}

const levelLabels: Record<PlacementResult["currentLevel"], string> = {
  a1: "A1",
  a2: "A2",
  b1: "B1",
  b2: "B2",
  c1: "C1",
};

export function summarizePlacementResult(
  result: PlacementResult,
  questions: readonly PlacementQuestion[],
  goal: RoadmapDraft["goal"],
): PlacementSummary {
  const questionById = new Map(questions.map((question) => [question.questionId, question]));
  return {
    levelLabel: levelLabels[result.currentLevel],
    scoreRows: (["a1", "a2", "b1", "b2", "c1"] as const).map((level) => ({
      level: levelLabels[level],
      ...result.scores[level],
    })),
    incorrect: result.review.filter((item) => !item.correct).map((item) => ({
      prompt: questionById.get(item.questionId)?.prompt ?? "",
      correctAnswer: item.correctAnswer,
      explanationVi: item.explanationVi,
    })),
    roadmapInput: { ...goal, currentLevel: result.currentLevel },
  };
}
