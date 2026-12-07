import { describe, expect, it } from "vitest";
import { inferPlacementLevel, scorePlacementQuestions, type PlacementQuestion } from "./placement.service";

function questions(correctByLevel: number[]): PlacementQuestion[] {
  return ["a1", "a2", "b1", "b2", "c1"].flatMap((level, levelIndex) =>
    Array.from({ length: 4 }, (_, index) => ({
      questionId: `placement_${levelIndex * 4 + index + 1}`,
      level: level as PlacementQuestion["level"],
      skill: "grammar" as const,
      prompt: `Question ${levelIndex}-${index}`,
      options: ["A", "B", "C", "D"],
      answer: index < correctByLevel[levelIndex] ? "A" : "B",
      explanation: "Explanation",
      explanationVi: "Giải thích",
    })),
  );
}

function answersForCounts(
  items: PlacementQuestion[],
  correctByLevel: number[],
): Array<{ questionId: string; choice: string }> {
  const seenByLevel = new Map<string, number>();
  return items.map((item) => {
    const index = seenByLevel.get(item.level) ?? 0;
    seenByLevel.set(item.level, index + 1);
    return {
      questionId: item.questionId,
      choice: index < correctByLevel[["a1", "a2", "b1", "b2", "c1"].indexOf(item.level)]
        ? item.answer
        : item.options.find((option) => option !== item.answer)!,
    };
  });
}

describe("placement scoring", () => {
  it("requires three correct answers per level and all lower levels to pass", () => {
    expect(inferPlacementLevel([4, 3, 3, 3, 3])).toBe("c1");
    expect(inferPlacementLevel([4, 4, 2, 4, 4])).toBe("a2");
    expect(inferPlacementLevel([2, 4, 4, 4, 4])).toBe("a1");
  });

  it("scores answer choices by their stored question level", () => {
    const items = questions([4, 3, 2, 1, 0]);
    const scores = scorePlacementQuestions(items, answersForCounts(items, [4, 3, 2, 1, 0]));
    expect(scores).toEqual({
      a1: { correct: 4, total: 4, passed: true },
      a2: { correct: 3, total: 4, passed: true },
      b1: { correct: 2, total: 4, passed: false },
      b2: { correct: 1, total: 4, passed: false },
      c1: { correct: 0, total: 4, passed: false },
    });
  });
});
