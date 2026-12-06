jest.mock("@react-native-async-storage/async-storage", () => ({
  __esModule: true,
  default: { getItem: jest.fn(), setItem: jest.fn() },
}));
jest.mock("@/services/api", () => ({ isMockMode: true }));
jest.mock("@/services/firebase", () => ({
  getFirebaseAuth: () => ({ currentUser: null }),
}));

import {
  clearGeneratedPracticeSessions,
  getGeneratedPracticeSession,
  saveGeneratedPracticeSession,
  toPlayableGeneratedQuestions,
} from "./generated-practice-session";
import { parseSavedGrammarItems } from "./grammar-bookmarks";

describe("generated practice session and saved grammar parser", () => {
  beforeEach(() => clearGeneratedPracticeSessions());

  it("attaches reading passage text and preserves fallback vs ai source", () => {
    const aiQuestions = toPlayableGeneratedQuestions({
      generatedBy: "ai",
      lessonIds: ["present_simple"],
      passages: [
        {
          id: "gp_1",
          text: "A sample passage with enough words.",
          lessonId: "present_simple",
          wordCount: 85,
        },
      ],
      questions: [
        {
          id: "gq_1",
          lessonId: "present_simple",
          skill: "grammar",
          gameType: "multiple_choice",
          topic: "tenses",
          level: 1,
          prompt: "What does the passage say?",
          options: ["A", "B"],
          answer: "A",
          explanation: "Reason",
          passageId: "gp_1",
          source: "ai",
        },
      ],
    });
    expect(aiQuestions).toHaveLength(1);
    expect(aiQuestions[0]).toMatchObject({
      itemType: "question",
      itemId: "gq_1",
      source: "ai",
      passageText: "A sample passage with enough words.",
    });

    const id = saveGeneratedPracticeSession({
      generatedBy: "fallback",
      lessonIds: ["present_simple"],
      passages: [],
      questions: [
        {
          id: "q_curated",
          lessonId: "present_simple",
          skill: "grammar",
          gameType: "fill_blank",
          topic: "tenses",
          level: 1,
          prompt: "She ___ here.",
          options: ["works", "work"],
          answer: "works",
          explanation: "Present simple",
        },
      ],
    });
    const session = getGeneratedPracticeSession(id);
    expect(session?.generatedBy).toBe("fallback");
    expect(session?.questions[0]?.source).toBe("curated");
  });

  it("parses saved tense and sentence bookmark ids", () => {
    expect(
      parseSavedGrammarItems([
        "tense:present_simple",
        "sentence:passive_voice",
        "bad_entry",
      ]),
    ).toEqual([
      { kind: "tense", id: "present_simple" },
      { kind: "sentence", id: "passive_voice" },
    ]);
  });
});
