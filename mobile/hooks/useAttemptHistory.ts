import { useCallback, useEffect, useRef, useState } from "react";
import { useIsFocused } from "@react-navigation/native";
import {
  api,
  type AttemptHistoryItem,
  type AttemptHistorySummary,
} from "@/services/api";
import { strings } from "@/constants/strings";

const EMPTY_SUMMARY: AttemptHistorySummary = {
  attemptCount: 0,
  correctCount: 0,
  correctRate: 0,
  byDay: [],
};

export function useAttemptHistory() {
  const [items, setItems] = useState<AttemptHistoryItem[]>([]);
  const [summary, setSummary] = useState<AttemptHistorySummary>(EMPTY_SUMMARY);
  const [cursor, setCursor] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loadMoreError, setLoadMoreError] = useState<string | null>(null);
  const requestIdRef = useRef(0);
  const isFocused = useIsFocused();

  const loadHistory = useCallback(async () => {
    const requestId = ++requestIdRef.current;
    setIsLoading(true);
    setError(null);
    setLoadMoreError(null);
    try {
      const response = await api.getHistory(20);
      if (requestId !== requestIdRef.current) return;
      setItems(response.items);
      setSummary(response.summary);
      setCursor(response.nextCursor);
    } catch (err) {
      if (requestId !== requestIdRef.current) return;
      setError(
        err instanceof Error ? err.message : strings.profile.historyLoadFailed,
      );
    } finally {
      if (requestId === requestIdRef.current) setIsLoading(false);
    }
  }, []);

  const loadMore = useCallback(async () => {
    if (!cursor || isLoadingMore || isLoading) return;
    const requestId = requestIdRef.current;
    setIsLoadingMore(true);
    setLoadMoreError(null);
    try {
      const response = await api.getHistory(20, cursor);
      if (requestId !== requestIdRef.current) return;
      setItems((prev) => {
        const seen = new Set(prev.map((item) => item.attemptId));
        return [...prev, ...response.items.filter((item) => !seen.has(item.attemptId))];
      });
      setCursor(response.nextCursor);
    } catch (err) {
      if (requestId !== requestIdRef.current) return;
      setLoadMoreError(
        err instanceof Error ? err.message : strings.profile.historyLoadFailed,
      );
    } finally {
      if (requestId === requestIdRef.current) setIsLoadingMore(false);
    }
  }, [cursor, isLoading, isLoadingMore]);

  useEffect(() => {
    if (isFocused) void loadHistory();
    return () => {
      requestIdRef.current += 1;
    };
  }, [isFocused, loadHistory]);

  return {
    items,
    summary,
    isLoading,
    isLoadingMore,
    error,
    loadMoreError,
    hasMore: Boolean(cursor),
    loadHistory,
    loadMore,
  };
}
