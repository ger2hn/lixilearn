import {
  getFillBlankHint,
  isArrangedSentenceCorrect,
  shuffleSentenceTokens,
} from "@/utils/arrange-sentence";

describe("arrange sentence helpers", () => {
  it("shuffles vocabulary example tokens deterministically", () => {
    const first = shuffleSentenceTokens("We read the book.", "word_read_verb");
    expect(shuffleSentenceTokens("We read the book.", "word_read_verb")).toEqual(first);
    expect(first).toHaveLength(4);
    expect(first.join(" ")).not.toBe("We read the book.");
  });

  it("shows one underscore per letter and optionally reveals the first", () => {
    expect(getFillBlankHint("apple")).toBe("_ _ _ _ _");
    expect(getFillBlankHint("apple", true)).toBe("a _ _ _ _");
  });

  it("accepts arranged words with punctuation spacing normalized", () => {
    expect(isArrangedSentenceCorrect("She reads books .", "She reads books.")).toBe(true);
  });
});
