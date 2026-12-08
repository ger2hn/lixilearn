import { describe, expect, it } from "vitest";
import { inferPlacementLevel, scorePlacementQuestions, type PlacementQuestion } from "./placement.service";
import { loadPlacementBank, selectPlacementQuestions, validatePlacementBank } from "./placement-bank";

function questions(correctByLevel: number[]): PlacementQuestion[] {
  return ["a1", "a2", "b1", "b2", "c1"].flatMap((level, levelIndex) =>
    Array.from({ length: 4 }, (_, index) => ({
      questionId: `pb_${level}_${String(index + 1).padStart(2, "0")}`,
      level: level as PlacementQuestion["level"],
      skill: "grammar" as const,
      tags: ["general"],
      prompt: `Question ${levelIndex}-${index}`,
      options: ["A", "B", "C", "D"],
      answer: index < correctByLevel[levelIndex] ? "A" : "B",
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

describe("placement question bank", () => {
  it("validates all levels, stable IDs, skills, and paired reading passages", () => {
    expect(validatePlacementBank()).toEqual([]);
    const files = loadPlacementBank();
    expect(files.flatMap((file) => file.questions)).toHaveLength(160);
    for (const file of files) {
      expect(file.passages).toHaveLength(8);
      expect(file.questions.filter((question) => question.skill === "grammar")).toHaveLength(8);
      expect(file.questions.filter((question) => question.skill === "vocab")).toHaveLength(8);
      expect(file.questions.filter((question) => question.skill === "reading")).toHaveLength(16);
    }
  });

  it("selects four per level, keeps reading pairs together, and prefers purpose tags", () => {
    const files = loadPlacementBank();
    const selected = selectPlacementQuestions(files, "workplace", new Set(), () => 0.5);
    expect(selected).toHaveLength(20);
    for (const level of ["a1", "a2", "b1", "b2", "c1"] as const) {
      const subset = selected.filter((question) => question.level === level);
      expect(subset).toHaveLength(4);
      expect(subset.filter((question) => question.skill === "grammar")).toHaveLength(1);
      expect(subset.filter((question) => question.skill === "vocab")).toHaveLength(1);
      const readings = subset.filter((question) => question.skill === "reading");
      expect(readings).toHaveLength(2);
      expect(readings[0].passageId).toBe(readings[1].passageId);
    }
    expect(selected.filter((question) => question.tags.includes("workplace")).length).toBeGreaterThan(0);
    const noRepeat = selectPlacementQuestions(files, "general", new Set(selected.map((question) => question.id)), () => 0.5);
    expect(noRepeat.some((question) => selected.some((prior) => prior.id === question.id))).toBe(false);
  });
});
