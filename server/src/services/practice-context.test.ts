import { describe, expect, it } from "vitest";
import type { ContentPackage } from "./content";
import { selectPracticeContexts } from "./practice-context";
import type { PracticeGenerateInput } from "./practice-schema";

function question(
  id: string,
  lessonId: string,
  topic: string,
): ContentPackage["questions"][number] {
  return {
    id,
    lessonId,
    skill: "grammar",
    gameType: "multiple_choice",
    topic,
    level: 1,
    prompt: id,
    options: ["a", "b"],
    answer: "a",
    explanation: "because",
    reviewed: false,
  };
}

function contentPackage(lessonId: string): ContentPackage {
  const topic = `grammar_${lessonId}`;
  return {
    topic: { id: topic, skill: "grammar", title: lessonId },
    lesson: {
      id: lessonId,
      skill: "grammar",
      topic,
      level: 1,
      title: lessonId,
      content: `${lessonId} content`,
    },
    questions: [question(`${lessonId}_q`, lessonId, topic)],
  };
}

const packages = [
  contentPackage("present_simple"),
  contentPackage("past_continuous"),
];
const sentences = [
  { id: "passive_voice", title: "Passive Voice", content: "Passive excerpt" },
];

function input(
  overrides: Partial<PracticeGenerateInput>,
): PracticeGenerateInput {
  return {
    source: "weak",
    count: 2,
    gameTypes: ["multiple_choice"],
    ...overrides,
  };
}

describe("selectPracticeContexts", () => {
  it("prefers saved lessons before weak ones", () => {
    const selected = selectPracticeContexts(
      packages,
      sentences,
      [
        {
          itemId: "past_continuous_q",
          topic: "grammar_past_continuous",
          correct: false,
          atMs: 10,
        },
      ],
      input({
        source: "mixed",
        savedItems: [{ kind: "tense", id: "present_simple" }],
      }),
    );
    expect(selected.map((item) => item.id)).toEqual([
      "present_simple",
      "past_continuous",
    ]);
  });

  it("ranks weak lessons by low accuracy, then more wrong answers, then older review", () => {
    const selected = selectPracticeContexts(
      packages,
      sentences,
      [
        {
          itemId: "present_simple_q",
          topic: null,
          correct: true,
          atMs: 50,
        },
        {
          itemId: "past_continuous_q",
          topic: null,
          correct: false,
          atMs: 10,
        },
      ],
      input({ source: "weak" }),
    );
    expect(selected[0]?.id).toBe("past_continuous");
  });

  it("uses the requested lesson, otherwise the basic lesson for a new account", () => {
    expect(
      selectPracticeContexts(
        packages,
        sentences,
        [],
        input({ source: "topic", lessonId: "passive_voice" }),
      ).map((item) => item.id),
    ).toEqual(["passive_voice"]);
    expect(
      selectPracticeContexts(packages, sentences, [], input({ source: "weak" }))[0]
        ?.id,
    ).toBe("present_simple");
  });

  it("sets the selected difficulty and removes lower-level fallbacks for AI levels", () => {
    const levelOne = selectPracticeContexts(
      packages,
      sentences,
      [],
      input({ source: "topic", lessonId: "present_simple", level: 1 }),
    )[0];
    const levelThree = selectPracticeContexts(
      packages,
      sentences,
      [],
      input({ source: "topic", lessonId: "present_simple", level: 3 }),
    )[0];

    expect(levelOne).toMatchObject({ level: 1, fallbackQuestions: [expect.anything()] });
    expect(levelThree).toMatchObject({ level: 3, samples: [], fallbackQuestions: [] });
  });
});
