import type { AttemptHistoryItem } from "@/services/api";
import {
  formatAccuracyPercent,
  formatResponseDuration,
  getHistoryContentText,
  getHistoryTypeLabel,
  groupHistoryByDate,
} from "./history-format";

function makeItem(
  overrides: Partial<AttemptHistoryItem>,
): AttemptHistoryItem {
  return {
    attemptId: "att-1",
    itemType: "question",
    itemId: "q-1",
    gameType: "multiple_choice",
    skill: "grammar",
    topic: "tenses",
    correct: true,
    responseTimeMs: 1500,
    createdAt: "2026-12-06T10:15:00.000Z",
    ...overrides,
  };
}

describe("history formatting helpers", () => {
  it("labels flashcard, vocabulary, and grammar items accurately", () => {
    expect(
      getHistoryTypeLabel(
        makeItem({ itemType: "word", gameType: "flashcard", skill: "vocabulary" }),
      ),
    ).toBe("Flashcard");
    expect(
      getHistoryTypeLabel(
        makeItem({ itemType: "word", gameType: "fill_blank", skill: "vocabulary" }),
      ),
    ).toBe("Từ vựng");
    expect(getHistoryTypeLabel(makeItem({}))).toBe("Ngữ pháp");
  });

  it("resolves word text from local vocabulary map and prefers Vietnamese prompt", () => {
    const words = new Map([["abandon_verb", "abandon"]]);
    expect(
      getHistoryContentText(
        makeItem({ itemType: "word", itemId: "abandon_verb", wordId: "abandon_verb" }),
        words,
      ),
    ).toBe("abandon");
    expect(
      getHistoryContentText(
        makeItem({ prompt: "English", promptVi: "Tiếng Việt" }),
        words,
      ),
    ).toBe("Tiếng Việt");
  });

  it("formats duration, accuracy, and groups items by date", () => {
    expect(formatResponseDuration(600)).toBe("< 1s");
    expect(formatResponseDuration(2340)).toBe("2.3s");
    expect(
      formatAccuracyPercent({
        attemptCount: 0,
        correctCount: 0,
        correctRate: 0,
        byDay: [],
      }),
    ).toBe("—");
    expect(
      formatAccuracyPercent({
        attemptCount: 3,
        correctCount: 2,
        correctRate: 2 / 3,
        byDay: [],
      }),
    ).toBe("67%");

    const groups = groupHistoryByDate([
      makeItem({ attemptId: "1", createdAt: "2026-12-06T08:00:00.000Z" }),
      makeItem({ attemptId: "2", createdAt: "2026-12-06T09:00:00.000Z" }),
      makeItem({ attemptId: "3", createdAt: "2026-12-05T09:00:00.000Z" }),
    ]);
    expect(groups).toHaveLength(2);
    expect(groups[0]?.items).toHaveLength(2);
    expect(groups[1]?.items).toHaveLength(1);
  });
});
