import AsyncStorage from "@react-native-async-storage/async-storage";
import { isMockMode } from "@/services/api";
import { getFirebaseAuth } from "@/services/firebase";
import { api } from "@/services/api";
import { strings } from "@/constants/strings";

function getStorageKey(): string {
  const uid = isMockMode ? "mock" : getFirebaseAuth().currentUser?.uid;
  if (!uid) throw new Error(strings.reports.sessionRequired);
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
  await AsyncStorage.removeItem("@reported_ai_questions:anonymous");
  const key = getStorageKey();
  const raw = await AsyncStorage.getItem(key);
  const legacy = parseReportedQuestionIds(raw);
  let remote: string[];
  try { remote = await api.getReportedQuestions(); } catch { return legacy; }
  if (legacy.length) {
    for (const id of legacy) if (!remote.includes(id)) await api.reportQuestion(id, "ai");
    await AsyncStorage.removeItem(key);
    return [...new Set([...remote, ...legacy])];
  }
  return remote;
}

export async function markQuestionReported(questionId: string): Promise<string[]> {
  const storageKey = getStorageKey();
  const current = parseReportedQuestionIds(await AsyncStorage.getItem(storageKey));
  const updated = current.includes(questionId)
    ? current
    : [...current, questionId];
  await AsyncStorage.setItem(storageKey, JSON.stringify(updated));
  await api.reportQuestion(questionId, "ai");
  return updated;
}
