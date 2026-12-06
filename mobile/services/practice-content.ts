import { getAllVocabularyData } from "@/data/vocabulary";
import {
  generateVocabularyQuestions,
  LOCAL_VOCABULARY_LESSON_ID,
} from "@/data/vocabularyQuestions";
import { strings } from "@/constants/strings";
import {
  api,
  type Lesson,
  type PlayableQuestion,
  type Question,
  type Skill,
} from "@/services/api";
import { getGrammarBookmarks } from "@/services/grammar-bookmarks";
import { getCompletedGrammarQuestionIds } from "@/services/grammar-practice-progress";

const vocabularyWords = getAllVocabularyData().allWords;

export const localVocabularyLesson: Lesson = {
  id: LOCAL_VOCABULARY_LESSON_ID,
  skill: "vocabulary",
  topic: "Oxford",
  level: 1,
  title: strings.game.localVocabularyLesson,
};

const isPlayableQuestion = (
  question: Question,
  skill: Skill,
): question is Question & {
  gameType: "multiple_choice" | "fill_blank" | "arrange_sentence";
} =>
  (question.gameType === "multiple_choice" || question.gameType === "fill_blank" ||
    question.gameType === "arrange_sentence") &&
  question.skill === skill &&
  (question.gameType === "fill_blank" ||
    (Array.isArray(question.options) && question.options.length > 0));

export async function getPracticeLessons(
  skill: Skill,
  source: string,
): Promise<Lesson[]> {
  if (skill === "vocabulary") return [localVocabularyLesson];
  const lessons = await api.getLessons({ skill: "grammar" });
  if (source !== "saved_grammar") return lessons;
  const bookmarks = await getGrammarBookmarks();
  const savedTenseIds = new Set(
    bookmarks
      .filter((id) => id.startsWith("tense:"))
      .map((id) => id.slice("tense:".length)),
  );
  return lessons.filter((lesson) => savedTenseIds.has(lesson.id));
}

export async function getPracticeQuestions(
  lesson: Lesson,
  skill: Skill,
  source: string,
  gameType: "multiple_choice" | "fill_blank" | "arrange_sentence" | null,
  letter: string | null,
  level = 1,
): Promise<{ questions: PlayableQuestion[]; allGrammarQuestionsCompleted: boolean }> {
  let questions: PlayableQuestion[];
  if (skill === "vocabulary") {
    let words = vocabularyWords;
    if (source === "due") {
      const dueIds = new Set((await api.getReviewDue(50)).map((item) => item.wordId));
      words = words.filter((word) => dueIds.has(word.id));
    } else if (source === "saved_vocabulary") {
      const savedIds = new Set(
        (await api.getWordProgress())
          .filter((item) => item.bookmarked)
          .map((item) => item.wordId),
      );
      words = words.filter((word) => savedIds.has(word.id));
    }
    const recentIds = source === "random" || source === "level_path"
      ? await getRecentlyPracticedItemIds("vocab", lesson.id)
      : undefined;
    questions = generateVocabularyQuestions(words, letter ?? undefined, gameType ?? undefined, {
      ...(source === "random" || source === "level_path"
        ? { seed: `${Date.now()}-${Math.random()}` }
        : {}),
      ...(recentIds ? { recentlySeenIds: recentIds } : {}),
      level: level as 1 | 2 | 3 | 4,
    });
  } else {
    const recentIds = await getRecentlyPracticedItemIds("grammar", lesson.id);
    questions = (await api.getQuestions(lesson.id))
      .filter((question) => isPlayableQuestion(question, "grammar"))
      .map((question) => ({
        ...question,
        itemType: "question" as const,
        itemId: question.id,
      }))
      .map((question) => ({ question, randomKey: Math.random() }))
      .sort((left, right) =>
        Number(recentIds.has(left.question.id)) - Number(recentIds.has(right.question.id)) ||
        left.randomKey - right.randomKey,
      )
      .map(({ question }) => question);
  }

  const requestedTypeQuestions = gameType
    ? questions.filter((question) => question.gameType === gameType)
    : questions;
  if (skill !== "grammar") {
    return { questions: requestedTypeQuestions, allGrammarQuestionsCompleted: false };
  }

  const completedIds = source === "level_path"
    ? new Set<string>()
    : new Set(await getCompletedGrammarQuestionIds());
  const availableQuestions = requestedTypeQuestions.filter(
    (question) => !completedIds.has(question.id),
  );
  return {
    questions: availableQuestions,
    allGrammarQuestionsCompleted:
      requestedTypeQuestions.length > 0 && availableQuestions.length === 0,
  };
}

async function getRecentlyPracticedItemIds(
  source: "vocab" | "grammar",
  lessonId: string,
): Promise<Set<string>> {
  try {
    const { items } = await api.getSessions(20);
    const matching = items
      .filter((session) => session.source === source && (!session.lessonId || session.lessonId === lessonId))
      .slice(0, 8);
    const sessions = await Promise.allSettled(matching.map((item) => api.getSession(item.id)));
    return new Set(sessions.flatMap((result) => result.status === "fulfilled"
      ? result.value.questions.map((question) =>
        question.itemType === "word" ? question.wordId : question.questionId,
      ).filter((id): id is string => Boolean(id))
      : []));
  } catch {
    return new Set();
  }
}
