import AsyncStorage from "@react-native-async-storage/async-storage";
import { strings } from "@/constants/strings";
import { isMockMode } from "@/services/api";
import { getFirebaseAuth } from "@/services/firebase";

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
    return parseCompletedIds(await AsyncStorage.getItem(getProgressKey()));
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
    const existingIds = parseCompletedIds(await AsyncStorage.getItem(key));
    const completedIds = [...new Set([...existingIds, ...questionIds])];
    await AsyncStorage.setItem(key, JSON.stringify(completedIds));
  } catch (error) {
    console.error(strings.review.practiceProgressSaveFailed, error);
    throw new Error(strings.review.practiceProgressSaveFailed);
  }
}
