import { getAllVocabularyData } from "@/data/vocabulary";

describe("Oxford vocabulary difficulty levels", () => {
  it("assigns every stable word ID to one of four ordered levels", () => {
    const { allWords } = getAllVocabularyData();
    const counts = new Map<number, number>([[1, 0], [2, 0], [3, 0], [4, 0]]);

    expect(allWords).toHaveLength(5946);
    for (const word of allWords) {
      expect([1, 2, 3, 4]).toContain(word.level);
      counts.set(word.level, (counts.get(word.level) ?? 0) + 1);
    }
    expect([...counts.values()].reduce((sum, count) => sum + count, 0)).toBe(5946);
    expect([...counts.values()]).toEqual([1487, 1486, 1487, 1486]);
  });
});
