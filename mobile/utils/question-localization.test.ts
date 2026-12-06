import {
  getQuestionPresentation,
  isQuestionAnswerCorrect,
} from "./question-localization";

describe("question localization", () => {
  it("keeps the English prompt without Vietnamese prompt/sentence translations and uses Vietnamese explanation", () => {
    expect(
      getQuestionPresentation({
        prompt: "Use Present Simple: She ___ English every day.",
        explanation: "Use the third-person singular form.",
        explanationVi: "Với “she”, động từ thêm -s ở thì hiện tại đơn.",
      }),
    ).toEqual({
      prompt: "Use Present Simple: She ___ English every day.",
      explanation: "Với “she”, động từ thêm -s ở thì hiện tại đơn.",
    });
  });

  it("falls back to the English explanation when explanationVi is absent or blank", () => {
    expect(
      getQuestionPresentation({
        prompt: "Choose the correct answer.",
        explanation: "Use the past form.",
        explanationVi: "  ",
      }),
    ).toEqual({
      prompt: "Choose the correct answer.",
      explanation: "Use the past form.",
    });
  });

  it("continues grading against the unchanged English answer", () => {
    const question = {
      answer: "studies",
      explanationVi: "Động từ thêm -s với chủ ngữ ngôi thứ ba số ít.",
    };

    expect(isQuestionAnswerCorrect(question.answer, "studies")).toBe(true);
    expect(isQuestionAnswerCorrect("học", question.answer)).toBe(false);
  });
});
