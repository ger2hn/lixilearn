jest.mock("@react-native-async-storage/async-storage", () => ({
  __esModule: true,
  default: { getItem: jest.fn(), setItem: jest.fn(), removeItem: jest.fn() },
}));
jest.mock("@/services/api", () => ({ isMockMode: false, api: { reportQuestion: jest.fn().mockResolvedValue(undefined), getReportedQuestions: jest.fn().mockResolvedValue([]) } }));
jest.mock("@/services/firebase", () => ({
  getFirebaseAuth: () => ({ currentUser: { uid: "learner-1" } }),
}));

import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  getReportedQuestionIds,
  markQuestionReported,
  parseReportedQuestionIds,
} from "./reported-questions";

describe("reported AI questions", () => {
  beforeEach(() => jest.clearAllMocks());

  it("parses invalid payloads safely", () => {
    expect(parseReportedQuestionIds(null)).toEqual([]);
    expect(parseReportedQuestionIds("{bad")).toEqual([]);
    expect(parseReportedQuestionIds("[1,2]")).toEqual([]);
  });

  it("persists reported question ids locally per uid without duplicates", async () => {
    jest.mocked(AsyncStorage.getItem)
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(JSON.stringify(["gq_1"]));

    await expect(markQuestionReported("gq_1")).resolves.toEqual(["gq_1"]);
    expect(AsyncStorage.setItem).toHaveBeenCalledWith(
      "@reported_ai_questions:learner-1",
      JSON.stringify(["gq_1"]),
    );

    await expect(markQuestionReported("gq_1")).resolves.toEqual(["gq_1"]);
    jest.mocked(AsyncStorage.getItem).mockResolvedValueOnce(
      JSON.stringify(["gq_1", "gq_2"]),
    );
    await expect(getReportedQuestionIds()).resolves.toEqual(["gq_1", "gq_2"]);
  });
});
