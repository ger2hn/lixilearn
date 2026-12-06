import { createHash } from "node:crypto";

export type CheckedGameType =
  | "multiple_choice"
  | "fill_blank"
  | "arrange_sentence";

export interface CheckedQuestion {
  gameType: CheckedGameType;
  prompt: string;
  promptVi?: string;
  options: string[];
  answer: string;
  explanation: string;
  explanationVi: string;
  sentenceVi?: string;
}

export interface CheckedPassage {
  text: string;
  wordCount: number;
}

export type CheckResult<T> =
  | { ok: true; value: T }
  | { ok: false; reason: string };

const GAME_TYPES: readonly string[] = [
  "multiple_choice",
  "fill_blank",
  "arrange_sentence",
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function normalizeText(text: string): string {
  return text.toLowerCase().replace(/\s+/g, " ").trim();
}

function sentenceTokens(text: string): string[] {
  return normalizeText(text)
    .replace(/[.,!?;:]/g, "")
    .split(" ")
    .filter(Boolean)
    .sort();
}

function requiredText(
  value: unknown,
  maxLength: number,
): string | undefined {
  if (typeof value !== "string") {
    return undefined;
  }
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > maxLength) {
    return undefined;
  }
  return trimmed;
}

function optionalText(
  value: unknown,
  maxLength: number,
): string | undefined {
  if (typeof value !== "string") {
    return undefined;
  }
  const trimmed = value.trim();
  if (!trimmed) {
    return undefined;
  }
  return trimmed.slice(0, maxLength);
}
function revealsAnswer(prompt: string, answer: string): boolean {
  const haystack = normalizeText(prompt).replace(/_+/g, " ");
  const needle = normalizeText(answer);
  if (!needle) {
    return true;
  }
  const escaped = needle.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const boundary = "[\\s.,!?;:()\"'\\[\\]/]";
  return new RegExp(`(?:^|${boundary})${escaped}(?:$|${boundary})`).test(haystack);
}

export function generatedQuestionId(prompt: string, answer: string): string {
  const hash = createHash("sha256")
    .update(`${normalizeText(prompt)}\n${normalizeText(answer)}`)
    .digest("hex");
  return `gq_${hash}`;
}

export function generatedPassageId(text: string): string {
  const hash = createHash("sha256").update(normalizeText(text)).digest("hex");
  return `gp_${hash}`;
}

export function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) {
    return 0;
  }
  return trimmed.split(/\s+/).length;
}

export function checkPassage(value: unknown): CheckResult<CheckedPassage> {
  const text = requiredText(value, 2_000);
  if (!text) {
    return { ok: false, reason: "passage" };
  }
  const wordCount = countWords(text);
  if (wordCount < 80 || wordCount > 150) {
    return { ok: false, reason: "passage-length" };
  }
  return { ok: true, value: { text, wordCount } };
}

export function checkGeneratedQuestion(
  value: unknown,
): CheckResult<CheckedQuestion> {
  if (!isRecord(value) || typeof value.gameType !== "string") {
    return { ok: false, reason: "invalid" };
  }
  if (!GAME_TYPES.includes(value.gameType)) {
    return { ok: false, reason: "game-type" };
  }
  const prompt = requiredText(value.prompt, 500);
  const promptVi = optionalText(value.promptVi, 500);
  const explanation = requiredText(value.explanation, 2_000);
  const explanationVi = requiredText(value.explanationVi, 2_000);
  const sentenceVi = optionalText(value.sentenceVi, 500);
  if (!prompt || !explanation) {
    return { ok: false, reason: "invalid" };
  }
  if (!explanationVi) {
    return { ok: false, reason: "missing-vietnamese" };
  }
  if (!Array.isArray(value.options) || value.options.length < 2 || value.options.length > 16) {
    return { ok: false, reason: "options" };
  }
  const options = value.options.map((option) =>
    typeof option === "string" ? option.trim() : "",
  );
  if (options.some((option) => !option || option.length > 200)) {
    return { ok: false, reason: "options" };
  }
  if (value.gameType !== "arrange_sentence") {
    const normalizedOptions = options.map(normalizeText);
    if (new Set(normalizedOptions).size !== normalizedOptions.length) {
      return { ok: false, reason: "duplicate-options" };
    }
  }
  const answerText = requiredText(value.answer, 500);
  if (!answerText) {
    return { ok: false, reason: "missing-answer" };
  }

  let answer = answerText;
  if (value.gameType === "arrange_sentence") {
    if (
      JSON.stringify(sentenceTokens(options.join(" "))) !==
      JSON.stringify(sentenceTokens(answerText))
    ) {
      return { ok: false, reason: "arrange" };
    }
  } else {
    const matches = options.filter(
      (option) => normalizeText(option) === normalizeText(answerText),
    );
    if (matches.length === 0) {
      return { ok: false, reason: "answer-not-in-options" };
    }
    if (matches.length > 1) {
      return { ok: false, reason: "no-single-answer" };
    }
    answer = matches[0];
  }

  if (revealsAnswer(prompt, answer)) {
    return { ok: false, reason: "answer-leak" };
  }

  return {
    ok: true,
    value: {
      gameType: value.gameType as CheckedGameType,
      prompt,
      ...(promptVi ? { promptVi } : {}),
      options,
      answer,
      explanation,
      explanationVi,
      ...(sentenceVi ? { sentenceVi } : {}),
    },
  };
}
