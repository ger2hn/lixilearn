import AsyncStorage from "@react-native-async-storage/async-storage";
import { strings } from "@/constants/strings";
import { isMockMode } from "@/services/api";
import { getFirebaseAuth } from "@/services/firebase";
import { api } from "@/services/api";

function getProgressKey(): string {
  const uid = isMockMode ? "mock" : getFirebaseAuth().currentUser?.uid;
  if (!uid) throw new Error(strings.grammarBookmarks.sessionRequired);
  return `@grammar_practice_completed:${uid}`;
}

function parseCompletedIds(value: string | null): string[] {
  if (!value) return [];
  try {
    const parsed: unknown = JSON.parse(value);
    if (
      Array.isArray(parsed) &&
      parsed.every((id): id is string => typeof id === "string")
    ) {
      return parsed;
    }
  } catch {
    // Dữ liệu hỏng được coi như chưa có tiến độ để không khóa bài học.
  }
  return [];
}

export async function getCompletedGrammarQuestionIds(): Promise<string[]> {
  try {
    const key = getProgressKey();
    const legacy = parseCompletedIds(await AsyncStorage.getItem(key));
    let remote: string[];
    try { remote = await api.getGrammarCompletedQuestionIds(); } catch { return legacy; }
    if (legacy.length) {
      const merged = [...new Set([...remote, ...legacy])];
      const migrated = await api.saveGrammarCompletedQuestionIds(merged);
      await AsyncStorage.removeItem(key);
      return migrated;
    }
    return remote;
  } catch (error) {
    console.error(strings.review.practiceProgressReadFailed, error);
    throw new Error(strings.review.practiceProgressReadFailed);
  }
}

export async function markGrammarQuestionsCompleted(
  questionIds: readonly string[],
): Promise<void> {
  try {
    const key = getProgressKey();
    let existingIds: string[];
    try { existingIds = await api.getGrammarCompletedQuestionIds(); }
    catch { existingIds = parseCompletedIds(await AsyncStorage.getItem(getProgressKey())); }
    if (!existingIds.length) existingIds = parseCompletedIds(await AsyncStorage.getItem(getProgressKey()));
    const completedIds = [...new Set([...existingIds, ...questionIds])];
    await AsyncStorage.setItem(key, JSON.stringify(completedIds));
    const saved = await api.saveGrammarCompletedQuestionIds(completedIds);
    await AsyncStorage.setItem(key, JSON.stringify(saved));
  } catch (error) {
    console.error(strings.review.practiceProgressSaveFailed, error);
    throw new Error(strings.review.practiceProgressSaveFailed);
  }
}
