export type ContentGameType =
  | "multiple_choice"
  | "fill_blank"
  | "flashcard"
  | "arrange_sentence";

export interface ContentTopic {
  id: string;
  skill: string;
  title: string;
}

export interface ContentLesson {
  id: string;
  skill: string;
  topic: string;
  level: string | number;
  title: string;
  content: string;
}

export interface ContentQuestion {
  id: string;
  lessonId: string;
  skill: string;
  gameType: ContentGameType;
  topic: string;
  level: string | number;
  prompt: string;
  promptVi?: string;
  options: string[];
  answer: string;
  explanation: string;
  explanationVi?: string;
  sentenceVi?: string;
  wordId?: string;
  reviewed: boolean;
}

export interface ContentPackage {
  topic: ContentTopic;
  lesson: ContentLesson;
  questions: ContentQuestion[];
}

const GAME_TYPES: readonly string[] = [
  "multiple_choice",
  "fill_blank",
  "flashcard",
  "arrange_sentence",
];

function isGameType(value: unknown): value is ContentGameType {
  return typeof value === "string" && GAME_TYPES.includes(value);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function hasLevel(value: unknown): value is string | number {
  return (
    (typeof value === "string" && value.trim().length > 0) ||
    (typeof value === "number" && Number.isFinite(value))
  );
}

function hasStringFields(
  value: Record<string, unknown>,
  fields: readonly string[],
): boolean {
  return fields.every(
    (field) =>
      typeof value[field] === "string" && value[field].trim().length > 0,
  );
}

function isContentQuestion(value: unknown): value is ContentQuestion {
  if (!isRecord(value)) {
    return false;
  }
  return (
    hasStringFields(value, [
      "id",
      "lessonId",
      "skill",
      "topic",
      "prompt",
      "answer",
    ]) &&
    typeof value.explanation === "string" &&
    isGameType(value.gameType) &&
    hasLevel(value.level) &&
    Array.isArray(value.options) &&
    value.options.every(
      (option) => typeof option === "string" && option.trim().length > 0,
    ) &&
    typeof value.reviewed === "boolean" &&
    isOptionalText(value.promptVi, 500) &&
    isOptionalText(value.explanationVi, 2_000) &&
    isOptionalText(value.sentenceVi, 500) &&
    (value.wordId === undefined || typeof value.wordId === "string")
  );
}

function isOptionalText(value: unknown, maxLength: number): boolean {
  return (
    value === undefined ||
    (typeof value === "string" &&
      value.trim().length > 0 &&
      value.length <= maxLength)
  );
}

function assertPackageShape(
  value: unknown,
  index: number,
): asserts value is ContentPackage {
  if (!isRecord(value) || !isRecord(value.topic) || !isRecord(value.lesson)) {
    throw new Error(`Content package ${index} must include topic and lesson objects`);
  }
  if (
    !hasStringFields(value.topic, ["id", "skill", "title"]) ||
    !hasStringFields(value.lesson, [
      "id",
      "skill",
      "topic",
      "title",
      "content",
    ]) ||
    !hasLevel(value.lesson.level) ||
    !Array.isArray(value.questions) ||
    !value.questions.every(isContentQuestion)
  ) {
    throw new Error(`Content package ${index} has an invalid topic, lesson, or question`);
  }
}

function normalizeText(text: string): string {
  return text.toLowerCase().replace(/\s+/g, " ").trim();
}

function sentenceTokens(text: string): string[] {
  return normalizeText(text)
    .replace(/[.,!?;:]/g, "")
    .split(" ")
    .filter(Boolean)
    .sort();
}

function assertFirestoreId(id: string, label: string): void {
  if (!/^[A-Za-z0-9_-]+$/.test(id)) {
    throw new Error(`${label} must be a Firestore-safe document id`);
  }
}

export function validateContentPackages(
  input: unknown,
): asserts input is ContentPackage[] {
  if (!Array.isArray(input) || input.length === 0) {
    throw new Error("Content must contain at least one package");
  }

  const topicDefinitions = new Map<string, string>();
  const lessonIds = new Set<string>();
  const questionIds = new Set<string>();
  const questionContent = new Set<string>();

  input.forEach((value, index) => {
    assertPackageShape(value, index);
    const { topic, lesson, questions } = value;
    assertFirestoreId(topic.id, "Topic id");
    assertFirestoreId(lesson.id, "Lesson id");
    const topicDefinition = JSON.stringify([topic.skill, topic.title]);
    const previousTopicDefinition = topicDefinitions.get(topic.id);
    if (
      previousTopicDefinition !== undefined &&
      previousTopicDefinition !== topicDefinition
    ) {
      throw new Error(`Conflicting topic definitions for ${topic.id}`);
    }
    topicDefinitions.set(topic.id, topicDefinition);

    if (lessonIds.has(lesson.id)) {
      throw new Error(`Duplicate lesson id: ${lesson.id}`);
    }
    lessonIds.add(lesson.id);
    if (lesson.topic !== topic.id || lesson.skill !== topic.skill) {
      throw new Error(`Lesson ${lesson.id} does not match its topic metadata`);
    }
    if (
      lesson.skill === "grammar" &&
      (questions.length < 8 || questions.length > 10)
    ) {
      throw new Error(`Grammar lesson ${lesson.id} must have 8 to 10 questions`);
    }

    for (const question of questions) {
      assertFirestoreId(question.id, "Question id");
      if (question.wordId !== undefined) {
        if (!/^[a-z0-9_]+$/.test(question.wordId)) {
          throw new Error(`Question ${question.id} has an invalid wordId`);
        }
      }
      if (questionIds.has(question.id)) {
        throw new Error(`Duplicate question id: ${question.id}`);
      }
      questionIds.add(question.id);

      if (
        question.lessonId !== lesson.id ||
        question.skill !== lesson.skill ||
        question.topic !== lesson.topic ||
        question.level !== lesson.level
      ) {
        throw new Error(`Question ${question.id} does not match its lesson metadata`);
      }
      if (!question.explanation.trim()) {
        throw new Error(`Question ${question.id} is missing an explanation`);
      }

      const normalizedOptions = question.options.map(normalizeText);
      if (question.options.length < 2) {
        throw new Error(`Question ${question.id} must have at least two options`);
      }

      if (question.gameType === "arrange_sentence") {
        if (
          JSON.stringify(sentenceTokens(question.options.join(" "))) !==
          JSON.stringify(sentenceTokens(question.answer))
        ) {
          throw new Error(
            `Question ${question.id} has an invalid arrange-sentence answer`,
          );
        }
      } else {
        if (new Set(normalizedOptions).size !== normalizedOptions.length) {
          throw new Error(`Question ${question.id} contains a duplicate option`);
        }
        if (
          question.options.filter(
            (option) => normalizeText(option) === normalizeText(question.answer),
          ).length !== 1
        ) {
          throw new Error(
            `Question ${question.id} must have exactly one correct answer`,
          );
        }
      }

      const contentKey = JSON.stringify([
        question.gameType,
        normalizeText(question.prompt),
        [...normalizedOptions].sort(),
        normalizeText(question.answer),
      ]);
      if (questionContent.has(contentKey)) {
        throw new Error(`Duplicate question content: ${question.id}`);
      }
      questionContent.add(contentKey);
    }
  });
}
