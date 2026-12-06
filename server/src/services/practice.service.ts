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
  normalizeText,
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

export type FallbackReason = "ai_unavailable" | "no_valid_questions";

export interface PracticeGenerateResult {
  generatedBy: "ai" | "fallback";
  fallbackReason?: FallbackReason;
  lessonIds: string[];
  passages: PracticePassageResponse[];
  questions: PracticeQuestionResponse[];
}

const DIAGNOSTIC_REASON_MAP: Record<string, string> = {
  invalid: "invalid_item",
  "game-type": "unsupported_game_type",
  "missing-vietnamese": "missing_vi",
  options: "invalid_options",
  "duplicate-options": "duplicate_options",
  "missing-answer": "no_single_answer",
  "answer-not-in-options": "answer_not_in_options",
  "no-single-answer": "no_single_answer",
  arrange: "arrange_tokens_mismatch",
  "answer-leak": "reveals_answer",
  passage: "passage_invalid",
  "passage-length": "passage_length",
};

function mapDiagnosticReason(reason: string): string {
  return DIAGNOSTIC_REASON_MAP[reason] ?? reason;
}

function recordDiagnostic(
  counts: Record<string, number>,
  reason: string,
): string {
  const code = mapDiagnosticReason(reason);
  counts[code] = (counts[code] ?? 0) + 1;
  return code;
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
  attemptLabel: string,
): PreparedQuestion[] {
  const questions = Array.isArray(raw)
    ? raw
    : isRecord(raw) && Array.isArray(raw.questions)
      ? raw.questions
      : undefined;
  if (!questions) {
    console.warn("[practice-ai] batch_invalid_shape", {
      attempt: attemptLabel,
      reason: "json_invalid",
      rootType: Array.isArray(raw) ? "array" : raw === null ? "null" : typeof raw,
      topLevelKeys: isRecord(raw) ? Object.keys(raw).slice(0, 8) : [],
    });
    return [];
  }
  if (Array.isArray(raw)) {
    console.warn("[practice-ai] batch_array_root_normalized", {
      attempt: attemptLabel,
      rawCount: questions.length,
    });
  }
  const passages =
    isRecord(raw) && Array.isArray(raw.passages) ? raw.passages : [];
  const prepared: PreparedQuestion[] = [];
  const reasonCounts: Record<string, number> = {};
  const rejectedItems: Array<{ index: number; gameType: string; reason: string }> = [];

  questions.forEach((question, index) => {
    const rawGameType =
      isRecord(question) && typeof question.gameType === "string"
        ? question.gameType
        : "unknown";
    const checked = checkGeneratedQuestion(question);
    if (!checked.ok) {
      const reason = recordDiagnostic(reasonCounts, checked.reason);
      rejectedItems.push({ index, gameType: rawGameType, reason });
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
        const reason = recordDiagnostic(reasonCounts, checkedPassage.reason);
        rejectedItems.push({
          index,
          gameType: checked.value.gameType,
          reason,
        });
        return;
      }
      passage = checkedPassage.value;
    }
    if (!gameTypeAllowed(checked.value.gameType, Boolean(passage), requested)) {
      const reason = recordDiagnostic(reasonCounts, "disallowed_game_type");
      rejectedItems.push({
        index,
        gameType: checked.value.gameType,
        reason,
      });
      return;
    }
    prepared.push({
      question: checked.value,
      passage,
      context: contexts[index % contexts.length] ?? contexts[0],
    });
  });

  console.info("[practice-ai] batch_summary", {
    attempt: attemptLabel,
    requestedGameTypes: [...requested],
    rawCount: questions.length,
    acceptedCount: prepared.length,
    rejectedCount: rejectedItems.length,
    reasonCounts,
    ...(rejectedItems.length > 0 ? { rejectedItems } : {}),
  });
  return prepared;
}

function dedupe(questions: PreparedQuestion[]): PreparedQuestion[] {
  const seen = new Set<string>();
  let duplicateCount = 0;
  const unique = questions.filter((item) => {
    const id = generatedQuestionId(item.question.prompt, item.question.answer);
    if (seen.has(id)) {
      duplicateCount += 1;
      return false;
    }
    seen.add(id);
    return true;
  });
  if (duplicateCount > 0) {
    console.warn("[practice-ai] duplicate_questions_dropped", {
      duplicateCount,
    });
  }
  return unique;
}

interface LowerLevelQuestion {
  promptKey: string;
  prompt: string;
  answer: string;
}

async function loadLowerLevelQuestions(
  contexts: PracticeLessonContext[],
  level: number,
): Promise<LowerLevelQuestion[]> {
  const documents = await Promise.all(contexts.map(async (context) => {
    const [curated, generated] = await Promise.all([
      db.collection("questions").where("lessonId", "==", context.id).get(),
      db.collection("generatedQuestions").where("lessonId", "==", context.id).get(),
    ]);
    return [...curated.docs, ...generated.docs].filter((document) => {
      const value = document.data().level;
      const existingLevel = typeof value === "number" ? value : Number(value ?? 1);
      return existingLevel < level;
    });
  }));
  return documents.flat().flatMap((document) => {
    const data = document.data();
    return typeof data.prompt === "string" && typeof data.answer === "string"
      ? [{ promptKey: normalizeText(data.prompt), prompt: data.prompt, answer: data.answer }]
      : [];
  });
}

function excludeLowerLevelDuplicates(
  questions: PreparedQuestion[],
  lowerLevelPrompts: ReadonlySet<string>,
): PreparedQuestion[] {
  return questions.filter((item) =>
    !lowerLevelPrompts.has(normalizeText(item.question.prompt)),
  );
}

function buildSchemaExample(gameTypes: readonly string[]): string {
  const hasReading = gameTypes.includes("reading");
  const examples: Record<string, unknown>[] = [];
  if (gameTypes.includes("multiple_choice")) {
    examples.push({
      gameType: "multiple_choice",
      prompt: "She ___ to work by bus every day.",
      options: ["go", "goes", "going", "went"],
      answer: "goes",
      explanation: "Singular subject 'She' takes -es in the simple present.",
      explanationVi: "Chủ ngữ số ít 'She' dùng động từ thêm -es ở thì hiện tại đơn.",
    });
  }
  if (gameTypes.includes("fill_blank")) {
    examples.push({
      gameType: "fill_blank",
      prompt: "He ___ coffee every morning.",
      options: ["drinks", "drink", "drinking", "drank"],
      answer: "drinks",
      explanation: "Habits use simple present; singular subject takes -s.",
      explanationVi: "Thói quen dùng thì hiện tại đơn; chủ ngữ số ít thêm -s.",
    });
  }
  if (gameTypes.includes("arrange_sentence")) {
    examples.push({
      gameType: "arrange_sentence",
      prompt: "Arrange the words into a correct sentence.",
      options: ["tea", "always", "They", "morning.", "in", "the", "drink"],
      answer: "They always drink tea in the morning.",
      explanation: "Adverb of frequency 'always' comes before the main verb.",
      explanationVi: "Trạng từ tần suất 'always' đứng trước động từ thường.",
    });
  }
  if (hasReading) {
    examples.push({
      gameType: "multiple_choice",
      prompt: "What does Linh usually do in the afternoon?",
      options: [
        "Reads in the library",
        "Plays football",
        "Cooks lunch",
        "Visits friends",
      ],
      answer: "Reads in the library",
      explanation: "The passage states she studies in the library in the afternoon.",
      explanationVi: "Đoạn văn nêu rõ buổi chiều Linh học ở thư viện.",
      passage: 0,
    });
  }
  const template = hasReading
    ? {
        passages: [
          {
            text: "Write one cohesive English passage of 90 to 140 words here.",
          },
        ],
        questions: examples,
      }
    : { questions: examples };
  return `Chỉ trả JSON đúng cấu trúc sau (không dùng markdown):\n${JSON.stringify(template)}`;
}

function buildPrompt(
  contexts: PracticeLessonContext[],
  gameTypes: readonly string[],
  count: number,
  avoidPrompts: string[],
): string {
  const requestedSet = new Set(gameTypes);
  const lessons = contexts
    .map((context) => {
      const matchingSamples = context.fallbackQuestions.filter((sample) =>
        requestedSet.has(sample.gameType),
      );
      const selectedSamples = (
        matchingSamples.length > 0 ? matchingSamples : context.samples
      ).slice(0, 2);
      const samples = selectedSamples.map((sample) => ({
        gameType: sample.gameType,
        prompt: sample.prompt,
        options: sample.options,
        answer: sample.answer,
        explanation: sample.explanation,
        explanationVi: sample.explanationVi ?? "",
      }));
      return [
        `Bài ${context.title} (${context.id}), cấp ${String(context.level)}.`,
        typeof context.level === "number" && context.level > 1
          ? `Độ khó cấp ${String(context.level)}: tạo câu mới khó hơn cấp trước, tăng độ dài và bẫy ngữ pháp nhẹ từ cấp 2; dùng cấu trúc phức tạp hơn ở cấp 3–4.`
          : "",
        context.content.slice(0, 1_500),
        samples.length
          ? `Câu mẫu: ${JSON.stringify(samples)}`
          : "Không có câu mẫu; hãy viết câu mới theo nội dung bài.",
      ].join("\n");
    })
    .join("\n\n")
    .slice(0, 8_500);

  const typeRules: string[] = [];
  if (requestedSet.has("fill_blank")) {
    typeRules.push(
      'Với "fill_blank": BẮT BUỘC đặt "gameType": "fill_blank" (KHÔNG đặt "multiple_choice"), prompt có chỗ trống "___", options gồm 3-4 phương án có đúng 1 answer.',
    );
  }
  if (requestedSet.has("arrange_sentence")) {
    typeRules.push(
      'Với "arrange_sentence": BẮT BUỘC đặt "gameType": "arrange_sentence"; prompt CHỈ là câu hướng dẫn ngắn tiếng Anh (tuyệt đối KHÔNG viết lại các từ xáo trộn hay đáp án vào prompt); options là mảng các từ đơn đã xáo trộn; answer là câu hoàn chỉnh ghép từ chính xác tất cả các từ trong options.',
    );
  }
  if (requestedSet.has("reading")) {
    typeRules.push(
      'Với "reading": viết 1 đoạn văn tiếng Anh dài 90 đến 140 từ (bắt buộc trong khoảng 80-150 từ) trong passages[0].text và các câu hỏi dùng gameType "multiple_choice" kèm "passage": 0.',
    );
  }

  return [
    `Hãy tạo ĐÚNG ${count} câu ngữ pháp hoặc đọc hiểu tiếng Anh mới.`,
    `Các gameType được phép trả về: ${gameTypes.join(", ")}.`,
    ...typeRules,
    "promptVi và sentenceVi là tùy chọn; chỉ bắt buộc prompt, options, answer, explanation, explanationVi.",
    avoidPrompts.length > 0
      ? `Không lặp các đề sau: ${avoidPrompts.join(" | ").slice(0, 1_000)}`
      : "",
    lessons,
    buildSchemaExample(gameTypes),
  ]
    .filter(Boolean)
    .join("\n\n");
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
  fallbackReason: FallbackReason,
): PracticeGenerateResult {
  console.warn("[practice-ai] entering_fallback", {
    fallbackReason,
    requestedGameTypes: gameTypes,
    requestedCount: count,
    lessonIds: contexts.map((context) => context.id),
  });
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
    fallbackReason,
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
        ...(item.question.promptVi ? { promptVi: item.question.promptVi } : {}),
        options: item.question.options,
        answer: item.question.answer,
        explanation: item.question.explanation,
        explanationVi: item.question.explanationVi,
        ...(item.question.sentenceVi ? { sentenceVi: item.question.sentenceVi } : {}),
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
      ...(item.question.promptVi ? { promptVi: item.question.promptVi } : {}),
      options: item.question.options,
      answer: item.question.answer,
      explanation: item.question.explanation,
      explanationVi: item.question.explanationVi,
      ...(item.question.sentenceVi ? { sentenceVi: item.question.sentenceVi } : {}),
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
  const lowerLevelQuestions = input.level && input.level > 1
    ? await loadLowerLevelQuestions(contexts, input.level)
    : [];
  const lowerLevelPrompts = new Set(lowerLevelQuestions.map((question) => question.promptKey));
  const avoidPrompts = lowerLevelQuestions.map(
    (question) => `${question.prompt} (đáp án: ${question.answer})`,
  );
  let accepted: PreparedQuestion[] = [];
  let hadValidModelResponse = false;
  try {
    const rawFirst = await requestModel(
      buildPrompt(contexts, input.gameTypes, input.count, avoidPrompts),
    );
    hadValidModelResponse = true;
    accepted = dedupe(
      excludeLowerLevelDuplicates(
        filterBatch(rawFirst, requested, contexts, "initial"),
        lowerLevelPrompts,
      ),
    );
  } catch (error) {
    if (error instanceof HttpError) {
      throw error;
    }
    const reasonCode =
      error instanceof GeminiCallError ? error.reasonCode : "unknown_error";
    console.warn("[practice-ai] model_call_failed", {
      attempt: "initial",
      reasonCode,
    });
    const fallbackReason =
      error instanceof GeminiCallError &&
      (error.reasonCode === "json_invalid" || error.reasonCode === "empty_response")
        ? "no_valid_questions"
        : "ai_unavailable";
    return fallbackResult(contexts, input.gameTypes, input.count, fallbackReason);
  }

  if (accepted.length < input.count) {
    try {
      const rawRetry = await requestModel(
        buildPrompt(
          contexts,
          input.gameTypes,
          input.count - accepted.length,
          [...avoidPrompts, ...accepted.map((item) => item.question.prompt)],
        ),
      );
      hadValidModelResponse = true;
      const more = excludeLowerLevelDuplicates(
        filterBatch(rawRetry, requested, contexts, "retry"),
        lowerLevelPrompts,
      );
      accepted = dedupe([...accepted, ...more]);
    } catch (error) {
      if (error instanceof HttpError) {
        throw error;
      }
      const reasonCode =
        error instanceof GeminiCallError ? error.reasonCode : "unknown_error";
      console.warn("[practice-ai] model_call_failed", {
        attempt: "retry",
        reasonCode,
      });
    }
  }

  const chosen = accepted.slice(0, input.count);
  if (chosen.length === 0) {
    return fallbackResult(
      contexts,
      input.gameTypes,
      input.count,
      hadValidModelResponse ? "no_valid_questions" : "ai_unavailable",
    );
  }
  return persistQuestions(chosen);
}
