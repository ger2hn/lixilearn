import type { VocabularyWord } from "@/types/vocabulary";
import type { PlayableQuestion } from "@/services/api";
import { strings } from "@/constants/strings";
import { shuffleSentenceTokens } from "@/utils/arrange-sentence";

export const LOCAL_VOCABULARY_LESSON_ID = "local_oxford_vocabulary";

const MAX_QUESTIONS = 20;

function primaryDefinition(word: VocabularyWord): string | undefined {
  return word.senses
    .map((sense) => sense.definition.trim())
    .find((definition) => definition.length > 0);
}

function stableHash(value: string): number {
  return [...value].reduce(
    (hash, character) => Math.imul(hash ^ character.charCodeAt(0), 16777619) >>> 0,
    2166136261,
  );
}

function wholeWordPattern(word: string): RegExp {
  const escapedWord = word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(
    `(^|[^A-Za-z0-9])(${escapedWord})(?=$|[^A-Za-z0-9])`,
    "i",
  );
}

function findExample(word: VocabularyWord): string | undefined {
  const wholeWord = wholeWordPattern(word.word);
  return word.senses
    .flatMap((sense) => sense.examples.map((example) => example.x.trim()))
    .find((example) => example.length > 0 && wholeWord.test(example));
}

function makeFillBlankQuestion(
  word: VocabularyWord,
  definition: string,
  example: string,
): PlayableQuestion {
  return {
    id: `local_${word.id}_fill_blank`,
    lessonId: LOCAL_VOCABULARY_LESSON_ID,
    skill: "vocabulary",
    gameType: "fill_blank",
    itemType: "word",
    itemId: word.id,
    topic: "Oxford",
    level: word.level,
    prompt: example.replace(
      wholeWordPattern(word.word),
      (_match, prefix: string) => `${prefix}_____`,
    ),
    answer: word.word,
    explanation: definition,
    wordId: word.id,
    reviewed: true,
  };
}

function makeDistractors(
  word: VocabularyWord,
  definition: string,
  wordsWithSamePartOfSpeech: VocabularyWord[],
): string[] {
  const wordIndex = wordsWithSamePartOfSpeech.findIndex(
    (candidate) => candidate.id === word.id,
  );
  const distractors: string[] = [];
  const seen = new Set([definition.toLowerCase()]);

  for (let offset = 1; offset < wordsWithSamePartOfSpeech.length; offset += 1) {
    const candidate =
      wordsWithSamePartOfSpeech[
        (wordIndex + offset) % wordsWithSamePartOfSpeech.length
      ];
    const candidateDefinition = primaryDefinition(candidate);
    if (
      candidate.id !== word.id &&
      candidateDefinition &&
      !seen.has(candidateDefinition.toLowerCase())
    ) {
      seen.add(candidateDefinition.toLowerCase());
      distractors.push(candidateDefinition);
    }
    if (distractors.length === 3) {
      break;
    }
  }
  return distractors;
}

function makeQuestion(
  word: VocabularyWord,
  definition: string,
  distractors: string[],
  example: string | undefined,
  requestedType?: PlayableQuestion["gameType"],
): PlayableQuestion | undefined {
  if (requestedType === "arrange_sentence") {
    if (!example) return undefined;
    return {
      id: `local_${word.id}_arrange_sentence`,
      lessonId: LOCAL_VOCABULARY_LESSON_ID,
      skill: "vocabulary",
      gameType: "arrange_sentence",
      itemType: "word",
      itemId: word.id,
      topic: "Oxford",
      level: word.level,
      prompt: strings.game.arrangePrompt,
      options: shuffleSentenceTokens(example, `${word.id}:arrange_sentence`),
      answer: example,
      explanation: definition,
      wordId: word.id,
      reviewed: true,
    };
  }
  if (requestedType === "fill_blank") {
    return example ? makeFillBlankQuestion(word, definition, example) : undefined;
  }
  if (requestedType === "multiple_choice" && distractors.length !== 3) {
    return undefined;
  }
  const useFillBlank = requestedType !== "multiple_choice" &&
    Boolean(example) && stableHash(word.id) % 2 === 1;
  if (useFillBlank && example) {
    return makeFillBlankQuestion(word, definition, example);
  }

  if (distractors.length === 3) {
    const choices = [definition, ...distractors];
    const answerIndex = stableHash(word.id) % choices.length;
    const options = [
      ...choices.slice(answerIndex),
      ...choices.slice(0, answerIndex),
    ];
    return {
      id: `local_${word.id}_multiple_choice`,
      lessonId: LOCAL_VOCABULARY_LESSON_ID,
      skill: "vocabulary",
      gameType: "multiple_choice",
      itemType: "word",
      itemId: word.id,
      topic: "Oxford",
      level: word.level,
      prompt: strings.game.meaningPrompt(word.word),
      options,
      answer: definition,
      explanation: definition,
      wordId: word.id,
      reviewed: true,
    };
  }

  if (example) {
    return makeFillBlankQuestion(word, definition, example);
  }
  return undefined;
}

export function generateVocabularyQuestions(
  words: readonly VocabularyWord[],
  letter?: string,
  gameType?: PlayableQuestion["gameType"],
  options: {
    seed?: string;
    recentlySeenIds?: ReadonlySet<string>;
    level?: VocabularyWord["level"];
  } = {},
): PlayableQuestion[] {
  const wordsByPartOfSpeech = new Map<string, VocabularyWord[]>();
  const wordsWithDefinitions = words
    .filter((word) => primaryDefinition(word) !== undefined)
    .slice()
    .sort((left, right) => left.id.localeCompare(right.id));
  const eligibleWords = wordsWithDefinitions.filter(
    (word) =>
      (!letter || word.word.toUpperCase().startsWith(letter)) &&
      (options.level === undefined || word.level === options.level),
  );
  if (options.seed) {
    eligibleWords.sort((left, right) => {
      const leftSeen = options.recentlySeenIds?.has(left.id) ? 1 : 0;
      const rightSeen = options.recentlySeenIds?.has(right.id) ? 1 : 0;
      return leftSeen - rightSeen ||
        stableHash(`${options.seed}:${left.id}`) - stableHash(`${options.seed}:${right.id}`);
    });
  }

  for (const word of wordsWithDefinitions) {
    const samePartOfSpeech = wordsByPartOfSpeech.get(word.pos) ?? [];
    samePartOfSpeech.push(word);
    wordsByPartOfSpeech.set(word.pos, samePartOfSpeech);
  }

  const questions: PlayableQuestion[] = [];
  for (const word of eligibleWords) {
    const definition = primaryDefinition(word);
    if (!definition) {
      continue;
    }
    const question = makeQuestion(
      word,
      definition,
      makeDistractors(
        word,
        definition,
        wordsByPartOfSpeech.get(word.pos) ?? [],
      ),
      findExample(word),
      gameType,
    );
    if (question) {
      questions.push(question);
    }
    if (questions.length === MAX_QUESTIONS) {
      break;
    }
  }
  return questions;
}
