import type {
  CreateSessionInput,
  PlayableQuestion,
  QuestionSession,
  SessionQuestionSnapshot,
  UpdateSessionResultInput,
} from "@/services/api";

export interface CompletedGameAnswer {
  itemId: string;
  userAnswer: string;
  correct: boolean;
}

export function snapshotCompletedQuestions(
  questions: readonly PlayableQuestion[],
  answers: readonly CompletedGameAnswer[],
): SessionQuestionSnapshot[] {
  if (questions.length !== answers.length) {
    throw new Error("Session result does not match its question set");
  }
  return questions.map((question, index) => {
    const answer = answers[index];
    if (answer.itemId !== question.itemId) {
      throw new Error("Session answers must keep the original item order");
    }
    return {
      ...(question.itemType === "word"
        ? { wordId: question.itemId }
        : { questionId: question.itemId }),
      itemType: question.itemType,
      gameType: question.gameType,
      prompt: question.prompt,
      options: question.options ?? [],
      correctAnswer: question.answer,
      explanation: question.explanation,
      ...(question.explanationVi ? { explanationVi: question.explanationVi } : {}),
      ...(question.passageText ? { passage: question.passageText } : {}),
      userAnswer: answer.userAnswer,
      correct: answer.correct,
    };
  });
}

export function buildCreateSessionInput(
  metadata: Omit<CreateSessionInput, "sessionId" | "questions">,
  questions: readonly PlayableQuestion[],
  answers: readonly CompletedGameAnswer[],
  sessionId: string,
): CreateSessionInput {
  return {
    ...metadata,
    sessionId,
    questions: snapshotCompletedQuestions(questions, answers),
  };
}

export function buildUpdateSessionResultInput(
  questions: readonly PlayableQuestion[],
  answers: readonly CompletedGameAnswer[],
): UpdateSessionResultInput {
  if (questions.length !== answers.length) {
    throw new Error("Session result does not match its question set");
  }
  return {
    answers: questions.map((question, index) => {
      const answer = answers[index];
      if (answer.itemId !== question.itemId) {
        throw new Error("Session answers must keep the original item order");
      }
      return answer;
    }),
  };
}

export function sessionToPlayableQuestions(
  session: QuestionSession,
): PlayableQuestion[] {
  return session.questions.map((question) => {
    const itemId = question.itemType === "word" ? question.wordId : question.questionId;
    if (!itemId) throw new Error("Session question is missing its item ID");
    return {
      id: itemId,
      lessonId: session.lessonId ?? "session_replay",
      skill: session.source === "vocab" ? "vocabulary" : "grammar",
      gameType: question.gameType,
      topic: session.topic ?? session.source,
      level: session.level ?? 1,
      prompt: question.prompt,
      options: [...question.options],
      answer: question.correctAnswer,
      explanation: question.explanation,
      ...(question.explanationVi ? { explanationVi: question.explanationVi } : {}),
      itemType: question.itemType,
      itemId,
      ...(question.passage ? { passageText: question.passage } : {}),
      ...(session.source === "ai" ? { source: "ai" as const } : { source: "curated" as const }),
    };
  });
}
