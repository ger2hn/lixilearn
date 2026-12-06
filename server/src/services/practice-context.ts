import { HttpError } from "../errors/http-error";
import type { ContentPackage, ContentQuestion } from "./content";
import type { PracticeGenerateInput } from "./practice-schema";

export interface AttemptSignal {
  itemId: string;
  topic: string | null;
  correct: boolean;
  atMs: number;
}

export interface SentenceSource {
  id: string;
  title: string;
  content: string;
}

export interface PracticeLessonContext {
  id: string;
  title: string;
  topic: string;
  level: string | number;
  content: string;
  samples: ContentQuestion[];
  fallbackQuestions: ContentQuestion[];
}

const BASIC_LESSON_ID = "present_simple";
const MAX_LESSONS = 3;

interface LessonStats {
  id: string;
  correct: number;
  total: number;
  lastAt: number;
}

function lessonFromPackage(
  contentPackage: ContentPackage,
): PracticeLessonContext {
  return {
    id: contentPackage.lesson.id,
    title: contentPackage.lesson.title,
    topic: contentPackage.topic.id,
    level: contentPackage.lesson.level,
    content: contentPackage.lesson.content,
    samples: contentPackage.questions.slice(0, 2),
    fallbackQuestions: contentPackage.questions,
  };
}

function basicQuestions(packages: ContentPackage[]): ContentQuestion[] {
  return (
    packages.find((item) => item.lesson.id === BASIC_LESSON_ID)?.questions ??
    packages[0]?.questions ??
    []
  );
}

export function selectPracticeContexts(
  packages: ContentPackage[],
  sentenceSources: SentenceSource[],
  signals: AttemptSignal[],
  input: PracticeGenerateInput,
): PracticeLessonContext[] {
  const byLessonId = new Map(
    packages.map((item) => [item.lesson.id, lessonFromPackage(item)]),
  );
  const bySentenceId = new Map(
    sentenceSources.map((sentence) => [sentence.id, sentence]),
  );
  const topicToLesson = new Map<string, string>();
  const questionToLesson = new Map<string, string>();
  for (const item of packages) {
    topicToLesson.set(item.topic.id, item.lesson.id);
    topicToLesson.set(item.lesson.id, item.lesson.id);
    for (const question of item.questions) {
      questionToLesson.set(question.id, item.lesson.id);
    }
  }
  const curatedFallback = basicQuestions(packages);

  function fromSentence(id: string): PracticeLessonContext {
    const sentence = bySentenceId.get(id);
    if (!sentence) {
      throw new HttpError(400, "Unknown lessonId");
    }
    return {
      id: sentence.id,
      title: sentence.title,
      topic: `sentence_${sentence.id}`,
      level: 1,
      content: sentence.content,
      samples: [],
      fallbackQuestions: curatedFallback,
    };
  }

  function fromLessonId(id: string): PracticeLessonContext {
    const lesson = byLessonId.get(id);
    if (lesson) {
      return lesson;
    }
    return fromSentence(id);
  }

  function fromSavedItem(kind: "tense" | "sentence", id: string): PracticeLessonContext {
    if (kind === "tense") {
      const lesson = byLessonId.get(id);
      if (!lesson) {
        throw new HttpError(400, "Unknown saved item");
      }
      return lesson;
    }
    if (!bySentenceId.has(id)) {
      throw new HttpError(400, "Unknown saved item");
    }
    return fromSentence(id);
  }

  function dedupe(contexts: PracticeLessonContext[]): PracticeLessonContext[] {
    const seen = new Set<string>();
    const unique: PracticeLessonContext[] = [];
    for (const context of contexts) {
      if (seen.has(context.id)) {
        continue;
      }
      seen.add(context.id);
      unique.push(context);
      if (unique.length === MAX_LESSONS) {
        break;
      }
    }
    return unique;
  }

  function weakLessons(): PracticeLessonContext[] {
    const stats = new Map<string, LessonStats>();
    for (const signal of signals) {
      const lessonId =
        questionToLesson.get(signal.itemId) ??
        (signal.topic ? topicToLesson.get(signal.topic) : undefined);
      if (!lessonId || !byLessonId.has(lessonId)) {
        continue;
      }
      const current = stats.get(lessonId) ?? {
        id: lessonId,
        correct: 0,
        total: 0,
        lastAt: signal.atMs,
      };
      current.total += 1;
      current.correct += Number(signal.correct);
      current.lastAt = Math.max(current.lastAt, signal.atMs);
      stats.set(lessonId, current);
    }
    return [...stats.values()]
      .sort((left, right) => {
        const leftAccuracy = left.correct / left.total;
        const rightAccuracy = right.correct / right.total;
        if (leftAccuracy !== rightAccuracy) {
          return leftAccuracy - rightAccuracy;
        }
        const leftWrong = left.total - left.correct;
        const rightWrong = right.total - right.correct;
        if (leftWrong !== rightWrong) {
          return rightWrong - leftWrong;
        }
        return left.lastAt - right.lastAt;
      })
      .map((item) => byLessonId.get(item.id))
      .filter((item): item is PracticeLessonContext => item !== undefined);
  }

  function basicOrSpecified(): PracticeLessonContext[] {
    if (input.lessonId) {
      return [fromLessonId(input.lessonId)];
    }
    const basic = byLessonId.get(BASIC_LESSON_ID);
    if (!basic) {
      throw new HttpError(400, "Unknown lessonId");
    }
    return [basic];
  }

  if (input.source === "topic") {
    const context = fromLessonId(input.lessonId ?? "");
    if (input.level === undefined) return [context];
    return [{
      ...context,
      level: input.level,
      ...(input.level > 1 ? { samples: [], fallbackQuestions: [] } : {}),
    }];
  }

  const saved = (input.savedItems ?? []).map((item) =>
    fromSavedItem(item.kind, item.id),
  );
  if (input.source === "saved") {
    return dedupe(saved);
  }

  const weak = weakLessons();
  if (input.source === "weak") {
    const selected = dedupe(weak);
    return selected.length > 0 ? selected : basicOrSpecified();
  }

  const mixed = dedupe([...saved, ...weak]);
  return mixed.length > 0 ? mixed : basicOrSpecified();
}
