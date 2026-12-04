import { describe, expect, it } from "vitest";
import { validateContentPackages } from "./content";

function packageWithQuestions() {
  return {
    topic: { id: "topic-a", skill: "grammar", title: "Test topic" },
    lesson: {
      id: "lesson-a",
      skill: "grammar",
      topic: "topic-a",
      level: 1,
      title: "Test lesson",
      content: "Original lesson content.",
    },
    questions: Array.from({ length: 8 }, (_, index) => ({
      id: `question-${index}`,
      lessonId: "lesson-a",
      skill: "grammar",
      gameType: "multiple_choice",
      topic: "topic-a",
      level: 1,
      prompt: `Choose answer ${index}.`,
      options: [`answer-${index}`, `wrong-${index}`, `other-${index}`],
      answer: `answer-${index}`,
      explanation: `Explanation ${index}.`,
      reviewed: false,
    })),
  };
}

describe("validateContentPackages", () => {
  it("accepts valid content with 8–10 explained questions per grammar lesson", () => {
    expect(() => validateContentPackages([packageWithQuestions()])).not.toThrow();
  });

  it("rejects duplicated choices, missing explanations, and duplicate questions", () => {
    const duplicatedChoice = packageWithQuestions();
    duplicatedChoice.questions[0].options[2] = "wrong-0";
    expect(() => validateContentPackages([duplicatedChoice])).toThrow(
      /duplicate option/i,
    );

    const missingExplanation = packageWithQuestions();
    missingExplanation.questions[0].explanation = "";
    expect(() => validateContentPackages([missingExplanation])).toThrow(
      /explanation/i,
    );

    const duplicateQuestion = packageWithQuestions();
    duplicateQuestion.questions[1].prompt = duplicateQuestion.questions[0].prompt;
    duplicateQuestion.questions[1].answer = duplicateQuestion.questions[0].answer;
    duplicateQuestion.questions[1].options = [
      ...duplicateQuestion.questions[0].options,
    ];
    expect(() => validateContentPackages([duplicateQuestion])).toThrow(
      /duplicate question/i,
    );
  });

  it("requires the arrange-sentence answer to use each supplied token exactly once", () => {
    const contentPackage = packageWithQuestions();
    contentPackage.questions[0].gameType = "arrange_sentence";
    contentPackage.questions[0].options = ["They", "the", "room", "clean"];
    contentPackage.questions[0].answer = "They clean the room.";

    expect(() => validateContentPackages([contentPackage])).not.toThrow();

    contentPackage.questions[0].options = ["They", "the", "room", "clean"];
    contentPackage.questions[0].answer = "They cleaned the room.";
    expect(() => validateContentPackages([contentPackage])).toThrow(
      /arrange-sentence/i,
    );
  });

  it("rejects document ids that cannot be used safely in Firestore paths", () => {
    const contentPackage = packageWithQuestions();
    contentPackage.questions[0].id = "invalid/question";

    expect(() => validateContentPackages([contentPackage])).toThrow(
      /Firestore-safe/i,
    );
  });
});
