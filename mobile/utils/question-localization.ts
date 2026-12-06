import type { Question } from "@/services/api";

type QuestionCopy = Pick<
  Question,
  "prompt" | "explanation" | "explanationVi"
>;

export interface QuestionPresentation {
  prompt: string;
  explanation: string;
}

export function getQuestionPresentation(
  question: QuestionCopy,
): QuestionPresentation {
  const explanationVi = question.explanationVi?.trim();

  return {
    prompt: question.prompt,
    explanation: explanationVi || question.explanation,
  };
}

export function isQuestionAnswerCorrect(
  submittedAnswer: string,
  expectedAnswer: string,
): boolean {
  return (
    submittedAnswer.trim().toLocaleLowerCase() ===
    expectedAnswer.trim().toLocaleLowerCase()
  );
}
