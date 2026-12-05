import { orderByRecommendation } from "./recommendation-order";
import type { Recommendation } from "./api";

const dueProgress = [
  { wordId: "first" },
  { wordId: "second" },
  { wordId: "third" },
];

describe("orderByRecommendation", () => {
  it("uses the API order even when probabilities are null", () => {
    const recommendations: Recommendation[] = [
      { itemId: "third", probability: null },
      { itemId: "first", probability: null },
    ];

    expect(orderByRecommendation(dueProgress, recommendations)).toEqual([
      dueProgress[2],
      dueProgress[0],
      dueProgress[1],
    ]);
  });

  it("ignores unknown and duplicate IDs and keeps the remaining SRS order", () => {
    const recommendations: Recommendation[] = [
      { itemId: "unknown", probability: 0.1 },
      { itemId: "second", probability: 0.2 },
      { itemId: "second", probability: 0.3 },
    ];

    expect(orderByRecommendation(dueProgress, recommendations)).toEqual([
      dueProgress[1],
      dueProgress[0],
      dueProgress[2],
    ]);
  });
});
