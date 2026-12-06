import { describe, expect, it } from "vitest";
import { validateContentPackages, type ContentPackage } from "./content";

function packageWithQuestions(): ContentPackage {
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

  it("accepts optional Vietnamese fields without changing the original answer or choices", () => {
    const contentPackage = packageWithQuestions();
    const question = contentPackage.questions[0];
    question.promptVi = "Chọn dạng đúng của động từ trong câu.";
    question.sentenceVi = "Tôi làm việc trong một dự án mỗi ngày.";
    question.explanationVi = "Chủ ngữ I dùng động từ nguyên mẫu ở hiện tại đơn.";

    expect(() => validateContentPackages([contentPackage])).not.toThrow();
    expect(question.answer).toBe("answer-0");
    expect(question.options.filter((option) => option === question.answer)).toHaveLength(1);
  });

  it("rejects empty or overlong optional Vietnamese fields", () => {
    const emptyTranslation = packageWithQuestions();
    emptyTranslation.questions[0].promptVi = "  ";
    expect(() => validateContentPackages([emptyTranslation])).toThrow(
      /invalid topic, lesson, or question/i,
    );

    const longTranslation = packageWithQuestions();
    longTranslation.questions[0].explanationVi = "x".repeat(2_001);
    expect(() => validateContentPackages([longTranslation])).toThrow(
      /invalid topic, lesson, or question/i,
    );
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
