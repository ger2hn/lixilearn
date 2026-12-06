import type {
  GeneratePracticeResponse,
  PlayableQuestion,
} from "@/services/api";

export interface GeneratedPracticeSession {
  generatedBy: "ai" | "fallback";
  questions: PlayableQuestion[];
}

const sessions = new Map<string, GeneratedPracticeSession>();
let nextId = 1;

export function toPlayableGeneratedQuestions(
  response: GeneratePracticeResponse,
): PlayableQuestion[] {
  const passagesById = new Map(
    response.passages.map((passage) => [passage.id, passage.text]),
  );

  return response.questions.flatMap((question): PlayableQuestion[] => {
    if (
      question.gameType !== "multiple_choice" &&
      question.gameType !== "fill_blank" &&
      question.gameType !== "arrange_sentence"
    ) {
      return [];
    }
    const passageText = question.passageId
      ? passagesById.get(question.passageId)
      : undefined;
    return [
      {
        ...question,
        gameType: question.gameType,
        itemType: "question",
        itemId: question.id,
        source:
          response.generatedBy === "fallback"
            ? "curated"
            : question.source ?? "ai",
        ...(passageText ? { passageText } : {}),
      },
    ];
  });
}

export function saveGeneratedPracticeSession(
  response: GeneratePracticeResponse,
): string {
  const id = `ai_${Date.now()}_${nextId++}`;
  sessions.set(id, {
    generatedBy: response.generatedBy,
    questions: toPlayableGeneratedQuestions(response),
  });
  return id;
}

export function getGeneratedPracticeSession(
  id: string,
): GeneratedPracticeSession | undefined {
  return sessions.get(id);
}

export function clearGeneratedPracticeSessions(): void {
  sessions.clear();
}
