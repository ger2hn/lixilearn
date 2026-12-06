import AsyncStorage from "@react-native-async-storage/async-storage";
import { isMockMode } from "@/services/api";
import { getFirebaseAuth } from "@/services/firebase";

function getStorageKey(): string {
  const uid = isMockMode ? "mock" : getFirebaseAuth().currentUser?.uid;
  if (!uid) {
    return "@reported_ai_questions:anonymous";
  }
  return `@reported_ai_questions:${uid}`;
}

export function parseReportedQuestionIds(serialized: string | null): string[] {
  if (!serialized) return [];
  try {
    const parsed: unknown = JSON.parse(serialized);
    if (
      Array.isArray(parsed) &&
      parsed.every((item): item is string => typeof item === "string")
    ) {
      return parsed;
    }
  } catch {
    return [];
  }
  return [];
}

export async function getReportedQuestionIds(): Promise<string[]> {
  const raw = await AsyncStorage.getItem(getStorageKey());
  return parseReportedQuestionIds(raw);
}

export async function markQuestionReported(questionId: string): Promise<string[]> {
  const storageKey = getStorageKey();
  const current = parseReportedQuestionIds(await AsyncStorage.getItem(storageKey));
  const updated = current.includes(questionId)
    ? current
    : [...current, questionId];
  await AsyncStorage.setItem(storageKey, JSON.stringify(updated));
  return updated;
}
