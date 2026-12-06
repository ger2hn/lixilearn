import { describe, expect, it } from "vitest";
import { summarizePracticeProgress } from "./practice-progress";

describe("practice level progress", () => {
  it("unlocks the next level after an 80% result and keeps the best score", () => {
    expect(summarizePracticeProgress([
      { source: "grammar", lessonId: "present_simple", level: 1, correctCount: 7, total: 10 },
      { source: "grammar", lessonId: "present_simple", level: 1, correctCount: 8, total: 10 },
      { source: "grammar", lessonId: "present_simple", level: 2, correctCount: 3, total: 5 },
    ])).toEqual([{
      topicId: "present_simple",
      levelsCompleted: [1],
      bestScorePerLevel: { 1: 0.8, 2: 0.6 },
      nextLevelAvailable: 2,
    }]);
  });

  it("groups vocabulary under its stable topic and unlocks one level at a time", () => {
    const progress = summarizePracticeProgress([
      { source: "vocab", topic: "A", level: 1, correctCount: 4, total: 5 },
      { source: "vocab", topic: "Z", level: 2, correctCount: 5, total: 5 },
    ]);
    expect(progress).toEqual([{
      topicId: "local_oxford_vocabulary",
      levelsCompleted: [1, 2],
      bestScorePerLevel: { 1: 0.8, 2: 1 },
      nextLevelAvailable: 3,
    }]);
  });

  it("returns level one for an uncompleted topic and null after level four", () => {
    expect(summarizePracticeProgress([
      { source: "grammar", lessonId: "past_simple", level: 1, correctCount: 2, total: 5 },
      { source: "ai", lessonId: "present_perfect", level: 4, correctCount: 9, total: 10 },
    ])).toMatchObject([
      { topicId: "past_simple", levelsCompleted: [], nextLevelAvailable: 1 },
      { topicId: "present_perfect", levelsCompleted: [4], nextLevelAvailable: 1 },
    ]);
    expect(summarizePracticeProgress([
      { source: "grammar", lessonId: "all_levels", level: 1, correctCount: 5, total: 5 },
      { source: "grammar", lessonId: "all_levels", level: 2, correctCount: 5, total: 5 },
      { source: "grammar", lessonId: "all_levels", level: 3, correctCount: 5, total: 5 },
      { source: "grammar", lessonId: "all_levels", level: 4, correctCount: 5, total: 5 },
    ])[0].nextLevelAvailable).toBeNull();
  });
});
