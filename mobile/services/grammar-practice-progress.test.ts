jest.mock("@react-native-async-storage/async-storage", () => ({
  __esModule: true,
  default: { getItem: jest.fn(), setItem: jest.fn(), removeItem: jest.fn() },
}));
jest.mock("@/services/api", () => ({ isMockMode: false, api: { getGrammarCompletedQuestionIds: jest.fn().mockResolvedValue([]), saveGrammarCompletedQuestionIds: jest.fn(async (ids: string[]) => ids) } }));
jest.mock("@/services/firebase", () => ({
  getFirebaseAuth: () => ({ currentUser: { uid: "student-a" } }),
}));

import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  getCompletedGrammarQuestionIds,
  markGrammarQuestionsCompleted,
} from "./grammar-practice-progress";

describe("grammar practice progress", () => {
  beforeEach(() => jest.clearAllMocks());

  it("stores completed question IDs under the current uid", async () => {
    jest.mocked(AsyncStorage.getItem).mockResolvedValueOnce(null);
    await markGrammarQuestionsCompleted(["question-a", "question-b"]);
    expect(AsyncStorage.setItem).toHaveBeenCalledWith(
      "@grammar_practice_completed:student-a",
      JSON.stringify(["question-a", "question-b"]),
    );
  });

  it("merges IDs without duplicates and reads them back", async () => {
    jest.mocked(AsyncStorage.getItem)
      .mockResolvedValueOnce(JSON.stringify(["question-a"]))
      .mockResolvedValueOnce(JSON.stringify(["question-a", "question-b"]));
    await markGrammarQuestionsCompleted(["question-a", "question-b"]);
    expect(AsyncStorage.setItem).toHaveBeenCalledWith(
      "@grammar_practice_completed:student-a",
      JSON.stringify(["question-a", "question-b"]),
    );
    await expect(getCompletedGrammarQuestionIds()).resolves.toEqual([
      "question-a",
      "question-b",
    ]);
  });
});
