import { describe, expect, it } from "vitest";
import {
  checkGeneratedQuestion,
  checkPassage,
  generatedQuestionId,
} from "./question-check";

function validQuestion(
  overrides: Record<string, unknown> = {},
): Record<string, unknown> {
  return {
    gameType: "multiple_choice",
    prompt: "Choose the simple present form.",
    promptVi: "Chọn dạng hiện tại đơn.",
    options: ["works", "working"],
    answer: "works",
    explanation: "Habits use the simple present.",
    explanationVi: "Thói quen dùng thì hiện tại đơn.",
    sentenceVi: "Cô ấy làm việc mỗi ngày.",
    ...overrides,
  };
}

describe("checkGeneratedQuestion", () => {
  it("accepts a question with one matching answer and Vietnamese text", () => {
    const result = checkGeneratedQuestion(validQuestion());
    expect(result.ok).toBe(true);
  });

  it("drops a question whose answer is not in the options", () => {
    const result = checkGeneratedQuestion(
      validQuestion({ answer: "worked" }),
    );
    expect(result).toMatchObject({ ok: false, reason: "answer-not-in-options" });
  });

  it("drops duplicate options and prompts that reveal the answer", () => {
    expect(
      checkGeneratedQuestion(validQuestion({ options: ["works", "Works"] })),
    ).toMatchObject({ ok: false, reason: "duplicate-options" });
    expect(
      checkGeneratedQuestion(
        validQuestion({ prompt: "The answer is works today." }),
      ),
    ).toMatchObject({ ok: false, reason: "answer-leak" });
    expect(
      checkGeneratedQuestion(
        validQuestion({ prompt: "Choose the answer (works)." }),
      ),
    ).toMatchObject({ ok: false, reason: "answer-leak" });
  });

  it("requires explanationVi while keeping promptVi and sentenceVi optional", () => {
    const { promptVi: _promptVi, sentenceVi: _sentenceVi, ...withoutPromptVi } =
      validQuestion();
    const optionalResult = checkGeneratedQuestion(withoutPromptVi);
    expect(optionalResult.ok).toBe(true);

    const { explanationVi: _explanationVi, ...withoutExplanationVi } =
      validQuestion();
    expect(checkGeneratedQuestion(withoutExplanationVi)).toMatchObject({
      ok: false,
      reason: "missing-vietnamese",
    });
  });

  it("checks arrange-sentence tokens (allowing repeated words) and keeps a stable id", () => {
    const arrange = validQuestion({
      gameType: "arrange_sentence",
      prompt: "Arrange the words.",
      options: ["the", "The", "manager", "bicycle", "repairs", "the"],
      answer: "The manager repairs the bicycle the",
    });
    expect(checkGeneratedQuestion(arrange).ok).toBe(true);
    expect(
      checkGeneratedQuestion({ ...arrange, answer: "The manager work" }),
    ).toMatchObject({ ok: false, reason: "arrange" });
    expect(generatedQuestionId("  She WORKS ", "works")).toBe(
      generatedQuestionId("she works", " Works "),
    );
  });

  it("does not mistake a fill-blank answer for a leaked answer", () => {
    expect(
      checkGeneratedQuestion(
        validQuestion({
          gameType: "fill_blank",
          prompt: "She ___ to work every day.",
          options: ["go", "goes", "going", "went"],
          answer: "goes",
        }),
      ).ok,
    ).toBe(true);
  });
});

describe("checkPassage", () => {
  it("accepts 80 to 150 words and rejects other lengths", () => {
    const words = (count: number) => Array.from({ length: count }, () => "word").join(" ");
    expect(checkPassage(words(80)).ok).toBe(true);
    expect(checkPassage(words(150)).ok).toBe(true);
    expect(checkPassage(words(79))).toMatchObject({
      ok: false,
      reason: "passage-length",
    });
    expect(checkPassage(words(151))).toMatchObject({
      ok: false,
      reason: "passage-length",
    });
  });
});
