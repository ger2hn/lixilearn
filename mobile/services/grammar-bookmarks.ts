import AsyncStorage from "@react-native-async-storage/async-storage";
import { strings } from "@/constants/strings";
import { isMockMode } from "@/services/api";
import { getFirebaseAuth } from "@/services/firebase";
import { api } from "@/services/api";

export type GrammarBookmarkKind = "tense" | "sentence";

export function parseSavedGrammarItems(
  bookmarkIds: string[],
): Array<{ kind: GrammarBookmarkKind; id: string }> {
  return bookmarkIds.flatMap((entry): Array<{ kind: GrammarBookmarkKind; id: string }> => {
    if (entry.startsWith("tense:") && entry.length > "tense:".length) {
      return [{ kind: "tense", id: entry.slice("tense:".length) }];
    }
    if (entry.startsWith("sentence:") && entry.length > "sentence:".length) {
      return [{ kind: "sentence", id: entry.slice("sentence:".length) }];
    }
    return [];
  });
}

export function createGrammarBookmarkId(
  kind: GrammarBookmarkKind,
  itemId: string,
): string {
  return `${kind}:${itemId}`;
}

function getBookmarkStorageKey(): string {
  const uid = isMockMode ? "mock" : getFirebaseAuth().currentUser?.uid;
  if (!uid) {
    throw new Error(strings.grammarBookmarks.sessionRequired);
  }
  return `@grammar_bookmarks:${uid}`;
}

function parseBookmarkIds(serializedIds: string | null): string[] {
  if (!serializedIds) return [];

  let parsed: unknown;
  try {
    parsed = JSON.parse(serializedIds);
  } catch {
    throw new Error(strings.grammarBookmarks.loadError);
  }
  if (
    !Array.isArray(parsed) ||
    !parsed.every((item): item is string => typeof item === "string")
  ) {
    throw new Error(strings.grammarBookmarks.loadError);
  }
  return parsed;
}

export async function getGrammarBookmarks(): Promise<string[]> {
  const storageKey = getBookmarkStorageKey();
  const existing = await AsyncStorage.getItem(storageKey);
  let remote: Array<{ kind: GrammarBookmarkKind; id: string }>;
  try { remote = await api.getGrammarBookmarks(); } catch { return parseBookmarkIds(existing); }
  if (existing) {
    const legacy = parseBookmarkIds(existing);
    for (const entry of legacy) {
      const [kind, ...parts] = entry.split(":");
      if ((kind === "tense" || kind === "sentence") && parts.length && !remote.some((item) => item.kind === kind && item.id === parts.join(":"))) await api.setGrammarBookmark(kind, parts.join(":"), true);
    }
    await AsyncStorage.removeItem(storageKey);
    return [...new Set([...remote.map(({ kind, id }) => createGrammarBookmarkId(kind, id)), ...legacy])];
  }
  return remote.map(({ kind, id }) => createGrammarBookmarkId(kind, id));
}

export async function setGrammarBookmark(
  bookmarkId: string,
  isSaved: boolean,
): Promise<string[]> {
  const storageKey = getBookmarkStorageKey();
  const [kind, ...parts] = bookmarkId.split(":");
  if ((kind !== "tense" && kind !== "sentence") || !parts.length) throw new Error(strings.grammarBookmarks.loadError);
  const currentIds = await getGrammarBookmarks();
  const updatedIds = isSaved ? [...new Set([...currentIds, bookmarkId])] : currentIds.filter((item) => item !== bookmarkId);
  await AsyncStorage.setItem(storageKey, JSON.stringify(updatedIds));
  await api.setGrammarBookmark(kind, parts.join(":"), isSaved);
  return updatedIds;
}
