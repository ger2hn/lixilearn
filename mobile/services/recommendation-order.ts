import type { Recommendation } from "./api";

export const orderByRecommendation = <T extends { wordId: string }>(
  dueProgress: T[],
  recommendations: Recommendation[],
): T[] => {
  const progressById = new Map(
    dueProgress.map((progress) => [progress.wordId, progress]),
  );
  const includedIds = new Set<string>();
  const ordered = recommendations.flatMap(({ itemId }) => {
    const progress = progressById.get(itemId);
    if (!progress || includedIds.has(itemId)) {
      return [];
    }
    includedIds.add(itemId);
    return [progress];
  });

  return [
    ...ordered,
    ...dueProgress.filter((progress) => !includedIds.has(progress.wordId)),
  ];
};
