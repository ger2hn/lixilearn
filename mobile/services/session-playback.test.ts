import type { PlayableQuestion, QuestionSession } from "@/services/api";
import {
  buildCreateSessionInput,
  buildUpdateSessionResultInput,
  sessionToPlayableQuestions,
  snapshotCompletedQuestions,
} from "./session-playback";

const questions: PlayableQuestion[] = [
  {
    id: "local_abandon_verb_multiple_choice",
    lessonId: "local_oxford_vocabulary",
    skill: "vocabulary",
    gameType: "multiple_choice",
    itemType: "word",
    itemId: "abandon_verb",
    topic: "Oxford",
    level: 1,
    prompt: "Choose the meaning of abandon.",
    options: ["leave", "arrive"],
    answer: "leave",
    explanation: "To leave something behind.",
  },
  {
    id: "question_1",
    lessonId: "present_simple",
    skill: "grammar",
    gameType: "arrange_sentence",
    itemType: "question",
    itemId: "question_1",
    topic: "tenses",
    level: 1,
    prompt: "Arrange the words.",
    options: ["She", "works"],
    answer: "She works",
    explanation: "Third-person singular takes -s.",
    explanationVi: "Ngôi thứ ba số ít thêm -s.",
    passageText: "A short passage.",
  },
];

const answers = [
  { itemId: "abandon_verb", userAnswer: "leave", correct: true },
  { itemId: "question_1", userAnswer: "She work", correct: false },
];

describe("session playback snapshots", () => {
  it("stores stable word/question ids and the latest answers", () => {
    const snapshots = snapshotCompletedQuestions(questions, answers);
    expect(snapshots).toMatchObject([
      { wordId: "abandon_verb", itemType: "word", userAnswer: "leave", correct: true },
      { questionId: "question_1", passage: "A short passage.", correct: false },
    ]);
    expect(
      buildCreateSessionInput(
        {
          source: "vocab",
          mode: "practice",
          gameTypes: ["multiple_choice", "arrange_sentence"],
          title: "Vocabulary",
        },
        questions,
        answers,
        "session_1",
      ).sessionId,
    ).toBe("session_1");
    expect(buildUpdateSessionResultInput(questions, answers).answers).toEqual(answers);
  });

  it("rebuilds the same playable items from a saved session snapshot", () => {
    const session: QuestionSession = {
      id: "session_1",
      source: "vocab",
      mode: "practice",
      gameTypes: ["multiple_choice"],
      title: "Vocabulary",
      createdAt: "2026-12-07T00:00:00.000Z",
      completedAt: "2026-12-07T00:00:00.000Z",
      updatedAt: "2026-12-07T00:00:00.000Z",
      attemptCount: 2,
      correctCount: 1,
      total: 2,
      questions: snapshotCompletedQuestions(questions, answers),
    };
    expect(sessionToPlayableQuestions(session)).toMatchObject([
      { itemType: "word", itemId: "abandon_verb", gameType: "multiple_choice" },
      { itemType: "question", itemId: "question_1", answer: "She works" },
    ]);
  });

  it("rejects mismatched question and answer arrays", () => {
    expect(() => snapshotCompletedQuestions(questions, answers.slice(0, 1))).toThrow();
  });
});
