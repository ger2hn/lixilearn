import AsyncStorage from "@react-native-async-storage/async-storage";
import type { RoadmapDraftResponse } from "@/services/api";
import { strings } from "@/constants/strings";
import { api, isMockMode } from "@/services/api";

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
const syncState = new Map<string, boolean>();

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
  if (isMockMode) syncState.set(uid, true);
  const cached = memoryCache.get(uid);
  if (cached && isMockMode) return cached;
  if (cached) {
    try { await api.getServerChatHistory(); syncState.set(uid, true); }
    catch { syncState.set(uid, false); return cached; }
  }
  const raw = await AsyncStorage.getItem(getChatHistoryStorageKey(uid));
  let messages: ChatHistoryMessage[] | null = null;
  try {
    messages = raw ? parseMessages(JSON.parse(raw)) : null;
  } catch {
    messages = null;
  }
  if (!isMockMode) {
    try {
      const remote = await api.getServerChatHistory();
      syncState.set(uid, true);
      if (remote.length) {
        const remoteIds = new Set(remote.map((item) => item.id));
        const pending = messages?.filter((item) => item.id !== "1" && !remoteIds.has(item.id)) ?? [];
        if (pending.length) {
          await api.importChatHistory(pending.map((item) => ({ id: item.id, role: item.isUser ? "user" : "assistant", text: item.text, createdAt: item.timestamp.toISOString(), ...(item.roadmapDraft ? { roadmapDraft: item.roadmapDraft } : {}) })));
        }
        const currentRemote = pending.length ? await api.getServerChatHistory() : remote;
        if (currentRemote.length) {
          messages = currentRemote.map((item) => ({ id: item.id, text: item.text, isUser: item.role === "user", timestamp: new Date(item.createdAt), ...(item.roadmapDraft ? { roadmapDraft: item.roadmapDraft } : {}) }));
          await AsyncStorage.setItem(getChatHistoryStorageKey(uid), JSON.stringify(messages.map((item) => ({ ...item, timestamp: item.timestamp.toISOString() }))));
        }
      } else if (messages?.some((item) => item.id !== "1")) {
        const legacyMessages = messages?.filter((item) => item.id !== "1") ?? [];
        await api.importChatHistory(legacyMessages.map((item) => ({ id: item.id, role: item.isUser ? "user" : "assistant", text: item.text, createdAt: item.timestamp.toISOString(), ...(item.roadmapDraft ? { roadmapDraft: item.roadmapDraft } : {}) })));
        const imported = await api.getServerChatHistory();
        if (imported.length) messages = imported.map((item) => ({ id: item.id, text: item.text, isUser: item.role === "user", timestamp: new Date(item.createdAt), ...(item.roadmapDraft ? { roadmapDraft: item.roadmapDraft } : {}) }));
        await AsyncStorage.removeItem(getChatHistoryStorageKey(uid));
      }
    } catch (error) {
      syncState.set(uid, false);
      if (!messages) throw error;
    }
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

export function isChatHistorySynced(uid: string): boolean {
  return syncState.get(uid) ?? false;
}

export function setChatHistorySynced(uid: string, synced: boolean): void {
  syncState.set(uid, synced);
}

export async function clearChatHistory(uid: string): Promise<void> {
  await api.deleteChatHistory();
  syncState.set(uid, true);
  await clearLocalChatHistory(uid);
}

export async function clearLocalChatHistory(uid: string): Promise<void> {
  memoryCache.delete(uid);
  await AsyncStorage.removeItem(getChatHistoryStorageKey(uid));
}

export function clearChatHistoryCacheForTests(): void {
  memoryCache.clear();
  syncState.clear();
}
