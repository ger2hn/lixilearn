import {
  getQuestionPresentation,
  isQuestionAnswerCorrect,
} from "./question-localization";

describe("question localization", () => {
  it("uses Vietnamese prompt and explanation while retaining the English sentence", () => {
    expect(
      getQuestionPresentation({
        prompt: "Use Present Simple: She ___ English every day.",
        promptVi: "Dùng thì hiện tại đơn để hoàn thành câu sau.",
        sentenceVi: "Cô ấy ___ tiếng Anh mỗi ngày.",
        explanation: "Use the third-person singular form.",
        explanationVi: "Với “she”, động từ thêm -s ở thì hiện tại đơn.",
      }),
    ).toEqual({
      prompt: "Dùng thì hiện tại đơn để hoàn thành câu sau.",
      englishPrompt: "Use Present Simple: She ___ English every day.",
      sentenceVi: "Cô ấy ___ tiếng Anh mỗi ngày.",
      explanation: "Với “she”, động từ thêm -s ở thì hiện tại đơn.",
    });
  });

  it("falls back to the original English fields when translations are absent or blank", () => {
    expect(
      getQuestionPresentation({
        prompt: "Choose the correct answer.",
        promptVi: "  ",
        explanation: "Use the past form.",
        explanationVi: "",
      }),
    ).toEqual({
      prompt: "Choose the correct answer.",
      explanation: "Use the past form.",
    });
  });

  it("continues grading against the unchanged English answer, not translated display text", () => {
    const question = {
      answer: "studies",
      promptVi: "Dùng thì hiện tại đơn.",
      explanationVi: "Động từ thêm -s với chủ ngữ ngôi thứ ba số ít.",
      sentenceVi: "Cô ấy ___ tiếng Anh mỗi ngày.",
    };

    expect(isQuestionAnswerCorrect(question.answer, "studies")).toBe(true);
    expect(isQuestionAnswerCorrect("học", question.answer)).toBe(false);
  });
});
