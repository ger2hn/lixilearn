import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  clearChatHistory,
  clearChatHistoryCacheForTests,
  createWelcomeMessage,
  getChatHistoryStorageKey,
  loadChatHistory,
  saveChatHistory,
} from "./chat-history";

jest.mock("@react-native-async-storage/async-storage", () =>
  require("@react-native-async-storage/async-storage/jest/async-storage-mock"),
);
jest.mock("@/services/api", () => ({ isMockMode: false, api: { getServerChatHistory: jest.fn().mockResolvedValue([]), importChatHistory: jest.fn().mockResolvedValue(undefined), deleteChatHistory: jest.fn().mockResolvedValue(undefined) } }));

describe("chat history local cache", () => {
  beforeEach(async () => {
    clearChatHistoryCacheForTests();
    await AsyncStorage.clear();
  });

  it("restores messages and roadmap cards after rebuilding the in-memory cache", async () => {
    const messages = [createWelcomeMessage(), {
      id: "user-1",
      text: "Tạo lộ trình cho tôi",
      isUser: true,
      timestamp: new Date("2026-12-07T10:00:00.000Z"),
      roadmapSaved: true,
    }];
    await saveChatHistory("uid-a", messages);
    clearChatHistoryCacheForTests();

    const restored = await loadChatHistory("uid-a");
    expect(restored).toEqual(messages);
    expect(restored[1].timestamp).toBeInstanceOf(Date);
    expect(await loadChatHistory("uid-b")).toEqual([expect.objectContaining({ text: expect.any(String), isUser: false })]);
  });

  it("clears only the selected user's history on logout", async () => {
    await saveChatHistory("uid-a", [createWelcomeMessage()]);
    await saveChatHistory("uid-b", [createWelcomeMessage()]);
    await clearChatHistory("uid-a");

    expect(await AsyncStorage.getItem(getChatHistoryStorageKey("uid-a"))).toBeNull();
    expect(await loadChatHistory("uid-b")).toHaveLength(1);
    expect(await loadChatHistory("uid-a")).toHaveLength(1);
  });

  it("falls back to the welcome message for invalid local data", async () => {
    await AsyncStorage.setItem(getChatHistoryStorageKey("uid-a"), "not-json");
    expect((await loadChatHistory("uid-a")).map((message) => message.text)).toEqual([createWelcomeMessage().text]);
  });
});
