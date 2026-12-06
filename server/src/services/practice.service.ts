import path from "node:path";
import { Timestamp } from "firebase-admin/firestore";
import { getSentence } from "../../../mobile/data/sentences";
import { env } from "../config/env";
import { HttpError } from "../errors/http-error";
import { db } from "../firebase";
import type { ContentQuestion } from "./content";
import { loadContentPackages } from "./content-files";
import { GeminiCallError, generatePracticeJson } from "./gemini.service";
import {
  selectPracticeContexts,
  type AttemptSignal,
  type PracticeLessonContext,
  type SentenceSource,
} from "./practice-context";
import type { PracticeGenerateInput } from "./practice-schema";
import {
  checkGeneratedQuestion,
  checkPassage,
  generatedPassageId,
  generatedQuestionId,
  type CheckedPassage,
  type CheckedQuestion,
} from "./question-check";

const SENTENCE_SOURCES: SentenceSource[] = [
  ["passive_voice", "Passive Voice"],
  ["reported_speech", "Reported Speech"],
  ["conditional_sentences", "Conditional Sentences"],
  ["wish_sentences", "Wish Sentences"],
  ["question_tags", "Question Tags"],
  ["imperative_sentences", "Imperative Sentences"],
  ["comparison_sentences", "Comparison Sentences"],
  ["exclamatory_sentences", "Exclamatory Sentences"],
].map(([id, title]) => ({
  id,
  title,
  content: (getSentence(id) ?? title).slice(0, 1_200),
}));

type PracticeModel = (prompt: string) => Promise<unknown>;

let practiceModelOverride: PracticeModel | null = null;

export function setPracticeModelForTests(model: PracticeModel | null): void {
  practiceModelOverride = model;
}

export interface PracticeQuestionResponse {
  id: string;
  lessonId: string;
  skill: string;
  gameType: string;
  topic: string;
  level: string | number;
  prompt: string;
  promptVi?: string;
  options: string[];
  answer: string;
  explanation: string;
  explanationVi?: string;
  sentenceVi?: string;
  passageId?: string;
  source: "ai" | "curated";
}

export interface PracticePassageResponse {
  id: string;
  text: string;
  lessonId: string;
  wordCount: number;
}

export interface PracticeGenerateResult {
  generatedBy: "ai" | "fallback";
  lessonIds: string[];
  passages: PracticePassageResponse[];
  questions: PracticeQuestionResponse[];
}

interface PreparedQuestion {
  question: CheckedQuestion;
  passage?: CheckedPassage;
  context: PracticeLessonContext;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

async function loadSignals(uid: string): Promise<AttemptSignal[]> {
  const snapshot = await db
    .collection("users")
    .doc(uid)
    .collection("attempts")
    .orderBy("at", "desc")
    .limit(200)
    .get();
  const signals: AttemptSignal[] = [];
  for (const document of snapshot.docs) {
    const data = document.data();
    if (typeof data.itemId !== "string" || typeof data.correct !== "boolean") {
      continue;
    }
    signals.push({
      itemId: data.itemId,
      topic: typeof data.topic === "string" ? data.topic : null,
      correct: data.correct,
      atMs: data.at instanceof Timestamp ? data.at.toMillis() : 0,
    });
  }
  return signals;
}

function gameTypeAllowed(
  gameType: string,
  hasPassage: boolean,
  requested: ReadonlySet<string>,
): boolean {
  const readingOnly = requested.size === 1 && requested.has("reading");
  if (requested.has(gameType) && !readingOnly) {
    return true;
  }
  return gameType === "multiple_choice" && hasPassage && requested.has("reading");
}

function filterBatch(
  raw: unknown,
  requested: ReadonlySet<string>,
  contexts: PracticeLessonContext[],
): PreparedQuestion[] {
  if (!isRecord(raw) || !Array.isArray(raw.questions)) {
    return [];
  }
  const passages = Array.isArray(raw.passages) ? raw.passages : [];
  const prepared: PreparedQuestion[] = [];
  raw.questions.forEach((question, index) => {
    const checked = checkGeneratedQuestion(question);
    if (!checked.ok) {
      return;
    }
    const passageIndex =
      requested.has("reading") &&
      isRecord(question) &&
      typeof question.passage === "number"
        ? question.passage
        : undefined;
    let passage: CheckedPassage | undefined;
    if (passageIndex !== undefined) {
      const passageValue = passages[passageIndex];
      const passageText =
        isRecord(passageValue) && typeof passageValue.text === "string"
          ? passageValue.text
          : passageValue;
      const checkedPassage = checkPassage(passageText);
      if (!checkedPassage.ok) {
        return;
      }
      passage = checkedPassage.value;
    }
    if (!gameTypeAllowed(checked.value.gameType, Boolean(passage), requested)) {
      return;
    }
    prepared.push({
      question: checked.value,
      passage,
      context: contexts[index % contexts.length] ?? contexts[0],
    });
  });
  return prepared;
}

function dedupe(questions: PreparedQuestion[]): PreparedQuestion[] {
  const seen = new Set<string>();
  return questions.filter((item) => {
    const id = generatedQuestionId(item.question.prompt, item.question.answer);
    if (seen.has(id)) {
      return false;
    }
    seen.add(id);
    return true;
  });
}

function buildPrompt(
  contexts: PracticeLessonContext[],
  gameTypes: readonly string[],
  count: number,
  avoidPrompts: string[],
): string {
  const lessons = contexts
    .map((context) => {
      const samples = context.samples.map((sample) => ({
        gameType: sample.gameType,
        prompt: sample.prompt,
        promptVi: sample.promptVi ?? "",
        options: sample.options,
        answer: sample.answer,
        explanation: sample.explanation,
        explanationVi: sample.explanationVi ?? "",
        sentenceVi: sample.sentenceVi ?? "",
      }));
      return [
        `Bài ${context.title} (${context.id}), cấp ${String(context.level)}.`,
        context.content,
        samples.length
          ? `Câu mẫu: ${JSON.stringify(samples)}`
          : "Không có câu mẫu; hãy viết câu mới theo nội dung bài.",
      ].join("\n");
    })
    .join("\n\n");
  return [
    `Hãy tạo ${count} câu ngữ pháp hoặc đọc hiểu mới.`,
    `Dạng được phép: ${gameTypes.join(", ")}.`,
    gameTypes.includes("reading")
      ? "reading là một đoạn văn tiếng Anh dài 80 đến 150 từ và các câu multiple_choice có trường passage là chỉ số đoạn trong mảng passages."
      : "",
    avoidPrompts.length > 0
      ? `Không lặp các đề sau: ${avoidPrompts.join(" | ")}`
      : "",
    lessons,
    'Chỉ trả JSON {"passages":[{"text":"..."}],"questions":[{"gameType":"multiple_choice","prompt":"...","promptVi":"...","options":["..."],"answer":"...","explanation":"...","explanationVi":"...","sentenceVi":"...","passage":0}]}.',
  ]
    .filter(Boolean)
    .join("\n\n")
    .slice(0, 12_000);
}

async function requestModel(prompt: string): Promise<unknown> {
  if (practiceModelOverride) {
    return practiceModelOverride(prompt);
  }
  const apiKey = env.geminiApiKey?.trim();
  if (!apiKey) {
    throw new GeminiCallError("Gemini is not configured");
  }
  return generatePracticeJson(prompt, apiKey);
}

function toCuratedQuestion(question: ContentQuestion): PracticeQuestionResponse {
  return {
    id: question.id,
    lessonId: question.lessonId,
    skill: question.skill,
    gameType: question.gameType,
    topic: question.topic,
    level: question.level,
    prompt: question.prompt,
    ...(question.promptVi ? { promptVi: question.promptVi } : {}),
    options: question.options,
    answer: question.answer,
    explanation: question.explanation,
    ...(question.explanationVi
      ? { explanationVi: question.explanationVi }
      : {}),
    ...(question.sentenceVi ? { sentenceVi: question.sentenceVi } : {}),
    source: "curated",
  };
}

function fallbackResult(
  contexts: PracticeLessonContext[],
  gameTypes: readonly string[],
  count: number,
): PracticeGenerateResult {
  const requested = new Set(gameTypes);
  const accepts = (gameType: string) =>
    requested.has(gameType) ||
    (gameType === "multiple_choice" && requested.has("reading"));
  let questions = contexts.flatMap((context) =>
    context.fallbackQuestions.filter((question) => accepts(question.gameType)),
  );
  if (questions.length === 0) {
    questions = contexts.flatMap((context) => context.fallbackQuestions);
  }
  return {
    generatedBy: "fallback",
    lessonIds: contexts.map((context) => context.id),
    passages: [],
    questions: questions.slice(0, count).map(toCuratedQuestion),
  };
}

async function persistQuestions(
  questions: PreparedQuestion[],
): Promise<PracticeGenerateResult> {
  const batch = db.batch();
  const createdAt = Timestamp.now();
  const passages = new Map<string, PracticePassageResponse>();
  const responseQuestions: PracticeQuestionResponse[] = [];

  for (const item of questions) {
    const id = generatedQuestionId(item.question.prompt, item.question.answer);
    let passageId: string | undefined;
    if (item.passage) {
      passageId = generatedPassageId(item.passage.text);
      if (!passages.has(passageId)) {
        const passage = {
          id: passageId,
          text: item.passage.text,
          lessonId: item.context.id,
          wordCount: item.passage.wordCount,
        };
        passages.set(passageId, passage);
        batch.set(
          db.collection("generatedPassages").doc(passageId),
          {
            ...passage,
            level: item.context.level,
            source: "ai",
            createdAt,
          },
          { merge: true },
        );
      }
    }
    batch.set(
      db.collection("generatedQuestions").doc(id),
      {
        id,
        source: "ai",
        lessonId: item.context.id,
        skill: "grammar",
        gameType: item.question.gameType,
        topic: item.context.topic,
        level: item.context.level,
        prompt: item.question.prompt,
        promptVi: item.question.promptVi,
        options: item.question.options,
        answer: item.question.answer,
        explanation: item.question.explanation,
        explanationVi: item.question.explanationVi,
        sentenceVi: item.question.sentenceVi,
        ...(passageId ? { passageId } : {}),
        createdAt,
      },
      { merge: true },
    );
    responseQuestions.push({
      id,
      lessonId: item.context.id,
      skill: "grammar",
      gameType: item.question.gameType,
      topic: item.context.topic,
      level: item.context.level,
      prompt: item.question.prompt,
      promptVi: item.question.promptVi,
      options: item.question.options,
      answer: item.question.answer,
      explanation: item.question.explanation,
      explanationVi: item.question.explanationVi,
      sentenceVi: item.question.sentenceVi,
      ...(passageId ? { passageId } : {}),
      source: "ai",
    });
  }
  await batch.commit();
  return {
    generatedBy: "ai",
    lessonIds: [...new Set(questions.map((item) => item.context.id))],
    passages: [...passages.values()],
    questions: responseQuestions,
  };
}

export async function generatePracticeSet(
  uid: string,
  input: PracticeGenerateInput,
): Promise<PracticeGenerateResult> {
  const packages = await loadContentPackages(
    path.resolve(process.cwd(), "content/grammar"),
  );
  const contexts = selectPracticeContexts(
    packages,
    SENTENCE_SOURCES,
    await loadSignals(uid),
    input,
  );
  const requested = new Set(input.gameTypes);
  let accepted: PreparedQuestion[] = [];
  try {
    accepted = dedupe(
      filterBatch(
        await requestModel(
          buildPrompt(contexts, input.gameTypes, input.count, []),
        ),
        requested,
        contexts,
      ),
    );
  } catch (error) {
    if (error instanceof HttpError) {
      throw error;
    }
    return fallbackResult(contexts, input.gameTypes, input.count);
  }

  if (accepted.length < input.count) {
    try {
      const more = filterBatch(
        await requestModel(
          buildPrompt(
            contexts,
            input.gameTypes,
            input.count - accepted.length,
            accepted.map((item) => item.question.prompt),
          ),
        ),
        requested,
        contexts,
      );
      accepted = dedupe([...accepted, ...more]);
    } catch (error) {
      if (error instanceof HttpError) {
        throw error;
      }
    }
  }

  const chosen = accepted.slice(0, input.count);
  if (chosen.length === 0) {
    return fallbackResult(contexts, input.gameTypes, input.count);
  }
  return persistQuestions(chosen);
}
