import { strings } from "@/constants/strings";
import type {
  AttemptHistoryItem,
  AttemptHistorySummary,
} from "@/services/api";

export interface HistoryDayGroup {
  dateKey: string;
  displayDate: string;
  items: AttemptHistoryItem[];
}

export function getHistoryTypeLabel(item: AttemptHistoryItem): string {
  if (item.gameType === "flashcard") {
    return strings.profile.historyTypeFlashcard;
  }
  if (item.itemType === "word") {
    return strings.profile.historyTypeVocabulary;
  }
  return strings.profile.historyTypeGrammar;
}

export function getHistoryContentText(
  item: AttemptHistoryItem,
  wordsById: ReadonlyMap<string, string>,
): string {
  if (item.itemType === "word") {
    const key = item.wordId ?? item.itemId;
    return wordsById.get(key) ?? key;
  }
  return item.promptVi?.trim() || item.prompt?.trim() || item.itemId;
}

export function formatResponseDuration(responseTimeMs: number): string {
  if (!Number.isFinite(responseTimeMs) || responseTimeMs < 1000) {
    return "< 1s";
  }
  return `${(responseTimeMs / 1000).toFixed(1)}s`;
}

export function getLocalDateKey(isoDate: string): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) {
    return isoDate.slice(0, 10);
  }
  const year = parsed.getFullYear();
  const month = String(parsed.getMonth() + 1).padStart(2, "0");
  const day = String(parsed.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function formatDisplayDate(dateKey: string): string {
  const parts = dateKey.split("-");
  if (parts.length !== 3) return dateKey;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export function formatLocalTime(isoDate: string): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return "";
  const hours = String(parsed.getHours()).padStart(2, "0");
  const minutes = String(parsed.getMinutes()).padStart(2, "0");
  return `${hours}:${minutes}`;
}

export function formatAccuracyPercent(summary: AttemptHistorySummary): string {
  if (summary.attemptCount === 0) return "—";
  return `${Math.round(summary.correctRate * 100)}%`;
}

export function groupHistoryByDate(
  items: AttemptHistoryItem[],
): HistoryDayGroup[] {
  const groups = new Map<string, AttemptHistoryItem[]>();
  for (const item of items) {
    const key = getLocalDateKey(item.createdAt);
    const list = groups.get(key);
    if (list) {
      list.push(item);
    } else {
      groups.set(key, [item]);
    }
  }
  return [...groups.entries()].map(([dateKey, dayItems]) => ({
    dateKey,
    displayDate: formatDisplayDate(dateKey),
    items: dayItems,
  }));
}
