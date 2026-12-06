import type { Question } from "@/services/api";

type QuestionCopy = Pick<
  Question,
  "prompt" | "promptVi" | "sentenceVi" | "explanation" | "explanationVi"
>;

export interface QuestionPresentation {
  prompt: string;
  englishPrompt?: string;
  sentenceVi?: string;
  explanation: string;
}

export function getQuestionPresentation(
  question: QuestionCopy,
): QuestionPresentation {
  const promptVi = question.promptVi?.trim();
  const sentenceVi = question.sentenceVi?.trim();
  const explanationVi = question.explanationVi?.trim();

  return {
    prompt: promptVi || question.prompt,
    ...(promptVi && sentenceVi ? { englishPrompt: question.prompt } : {}),
    ...(sentenceVi ? { sentenceVi } : {}),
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
