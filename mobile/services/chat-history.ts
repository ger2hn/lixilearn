import AsyncStorage from "@react-native-async-storage/async-storage";
import type { RoadmapDraftResponse } from "@/services/api";
import { strings } from "@/constants/strings";

export interface ChatHistoryMessage {
  id: string;
  text: string;
  isUser: boolean;
  timestamp: Date;
  roadmapDraft?: RoadmapDraftResponse;
  roadmapSaved?: boolean;
  roadmapError?: string;
}

const STORAGE_PREFIX = "lixilearn_chat_history_v1";
const memoryCache = new Map<string, ChatHistoryMessage[]>();

export const getChatHistoryStorageKey = (uid: string): string =>
  `${STORAGE_PREFIX}:${encodeURIComponent(uid)}`;

export const createWelcomeMessage = (): ChatHistoryMessage => ({
  id: "1",
  text: strings.chat.welcome,
  isUser: false,
  timestamp: new Date(),
});

function parseMessages(value: unknown): ChatHistoryMessage[] | null {
  if (!Array.isArray(value)) return null;
  const messages: ChatHistoryMessage[] = [];
  for (const item of value) {
    if (typeof item !== "object" || item === null) return null;
    const message = item as Record<string, unknown>;
    const timestamp = typeof message.timestamp === "string" ? new Date(message.timestamp) : new Date(NaN);
    if (
      typeof message.id !== "string" || typeof message.text !== "string" ||
      typeof message.isUser !== "boolean" || Number.isNaN(timestamp.getTime())
    ) return null;
    messages.push({
      id: message.id,
      text: message.text,
      isUser: message.isUser,
      timestamp,
      ...(message.roadmapDraft && typeof message.roadmapDraft === "object"
        ? { roadmapDraft: message.roadmapDraft as RoadmapDraftResponse }
        : {}),
      ...(typeof message.roadmapSaved === "boolean" ? { roadmapSaved: message.roadmapSaved } : {}),
      ...(typeof message.roadmapError === "string" ? { roadmapError: message.roadmapError } : {}),
    });
  }
  return messages;
}

export function getCachedChatHistory(uid: string): ChatHistoryMessage[] | null {
  return memoryCache.get(uid) ?? null;
}

export async function loadChatHistory(uid: string): Promise<ChatHistoryMessage[]> {
  const cached = memoryCache.get(uid);
  if (cached) return cached;
  const raw = await AsyncStorage.getItem(getChatHistoryStorageKey(uid));
  let messages: ChatHistoryMessage[] | null = null;
  try {
    messages = raw ? parseMessages(JSON.parse(raw)) : null;
  } catch {
    messages = null;
  }
  if (!messages) messages = [createWelcomeMessage()];
  memoryCache.set(uid, messages);
  return messages;
}

export async function saveChatHistory(uid: string, messages: ChatHistoryMessage[]): Promise<void> {
  memoryCache.set(uid, messages);
  await AsyncStorage.setItem(
    getChatHistoryStorageKey(uid),
    JSON.stringify(messages.map((message) => ({ ...message, timestamp: message.timestamp.toISOString() }))),
  );
}

export async function clearChatHistory(uid: string): Promise<void> {
  memoryCache.delete(uid);
  await AsyncStorage.removeItem(getChatHistoryStorageKey(uid));
}

export function clearChatHistoryCacheForTests(): void {
  memoryCache.clear();
}
