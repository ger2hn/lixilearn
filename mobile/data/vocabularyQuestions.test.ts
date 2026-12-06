import type { VocabularyWord } from "@/types/vocabulary";
import { generateVocabularyQuestions } from "@/data/vocabularyQuestions";

const word: VocabularyWord = {
  id: "read_verb",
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
});
