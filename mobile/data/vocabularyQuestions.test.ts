import type { VocabularyWord } from "@/types/vocabulary";
import { generateVocabularyQuestions } from "@/data/vocabularyQuestions";

const word: VocabularyWord = {
  id: "read_verb",
  level: 1,
  word: "read",
  pos: "verb",
  phonetic: "",
  phonetic_text: "",
  phonetic_am: "",
  phonetic_am_text: "",
  senses: [{ definition: "look at written words", examples: [{ cf: "", x: "We read the book." }] }],
};

describe("local vocabulary questions", () => {
  it("generates stable arrange sentence questions from Oxford examples", () => {
    const first = generateVocabularyQuestions([word], undefined, "arrange_sentence");
    const second = generateVocabularyQuestions([word], undefined, "arrange_sentence");

    expect(first).toEqual(second);
    expect(first).toHaveLength(1);
    expect(first[0]).toMatchObject({
      gameType: "arrange_sentence",
      itemType: "word",
      itemId: word.id,
      answer: "We read the book.",
    });
    expect(first[0].options).toHaveLength(4);
  });

  it("does not create arrange sentence questions without an Oxford example", () => {
    const noExample = { ...word, senses: [{ definition: "look at written words", examples: [] }] };
    expect(generateVocabularyQuestions([noExample], undefined, "arrange_sentence")).toEqual([]);
  });

  it("prioritizes unseen words and varies each fresh set while preserving IDs", () => {
    const words = Array.from({ length: 24 }, (_, index) => ({
      ...word,
      id: `word_${index}`,
      word: `word${index}`,
      senses: [{ definition: `definition ${index}`, examples: [] }],
    }));
    const seen = new Set(words.slice(0, 20).map((item) => item.id));
    const first = generateVocabularyQuestions(words, undefined, "multiple_choice", {
      seed: "set-one",
      recentlySeenIds: seen,
    });
    const second = generateVocabularyQuestions(words, undefined, "multiple_choice", {
      seed: "set-two",
      recentlySeenIds: seen,
    });

    expect(first).toHaveLength(20);
    expect(first.some((question) => !seen.has(question.itemId))).toBe(true);
    expect(first.map((question) => question.itemId)).not.toEqual(
      second.map((question) => question.itemId),
    );
    expect(new Set([...first, ...second].map((question) => question.id)).size).toBeGreaterThan(20);
  });

  it("generates only words assigned to the selected level", () => {
    const words = [
      { ...word, id: "basic_verb", level: 1 as const },
      { ...word, id: "advanced_verb", level: 4 as const },
    ];
    expect(generateVocabularyQuestions(words, undefined, "arrange_sentence", { level: 4 }))
      .toMatchObject([{ itemId: "advanced_verb", level: 4 }]);
  });
});
