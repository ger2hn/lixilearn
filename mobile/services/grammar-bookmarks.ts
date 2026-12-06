import AsyncStorage from "@react-native-async-storage/async-storage";
import { strings } from "@/constants/strings";
import { isMockMode } from "@/services/api";
import { getFirebaseAuth } from "@/services/firebase";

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
  const serializedIds = await AsyncStorage.getItem(storageKey);
  return parseBookmarkIds(serializedIds);
}

export async function setGrammarBookmark(
  bookmarkId: string,
  isSaved: boolean,
): Promise<string[]> {
  const storageKey = getBookmarkStorageKey();
  const currentIds = parseBookmarkIds(await AsyncStorage.getItem(storageKey));
  const updatedIds = isSaved
    ? [...new Set([...currentIds, bookmarkId])]
    : currentIds.filter((item) => item !== bookmarkId);
  await AsyncStorage.setItem(storageKey, JSON.stringify(updatedIds));
  return updatedIds;
}
