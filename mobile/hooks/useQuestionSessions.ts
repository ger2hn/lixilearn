import { useCallback, useEffect, useRef, useState } from "react";
import { useIsFocused } from "@react-navigation/native";
import { api, type QuestionSessionSummary } from "@/services/api";
import { strings } from "@/constants/strings";

export function useQuestionSessions() {
  const [items, setItems] = useState<QuestionSessionSummary[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loadMoreError, setLoadMoreError] = useState<string | null>(null);
  const requestId = useRef(0);
  const loadingMore = useRef(false);
  const isFocused = useIsFocused();

  const load = useCallback(async () => {
    const currentRequest = ++requestId.current;
    setIsLoading(true);
    setError(null);
    setLoadMoreError(null);
    try {
      const page = await api.getSessions(20);
      if (currentRequest !== requestId.current) return;
      setItems(page.items);
      setCursor(page.nextCursor);
    } catch (loadErrorValue) {
      if (currentRequest !== requestId.current) return;
      setError(
        loadErrorValue instanceof Error
          ? loadErrorValue.message
          : strings.sessions.loadFailed,
      );
    } finally {
      if (currentRequest === requestId.current) setIsLoading(false);
    }
  }, []);

  const loadMore = useCallback(async () => {
    if (!cursor || isLoading || loadingMore.current) return;
    loadingMore.current = true;
    setIsLoadingMore(true);
    setLoadMoreError(null);
    const currentRequest = requestId.current;
    try {
      const page = await api.getSessions(20, cursor);
      if (currentRequest !== requestId.current) return;
      setItems((previous) => {
        const seen = new Set(previous.map((session) => session.id));
        return [...previous, ...page.items.filter((session) => !seen.has(session.id))];
      });
      setCursor(page.nextCursor);
    } catch (loadErrorValue) {
      if (currentRequest !== requestId.current) return;
      setLoadMoreError(
        loadErrorValue instanceof Error
          ? loadErrorValue.message
          : strings.sessions.loadFailed,
      );
    } finally {
      if (currentRequest === requestId.current) {
        loadingMore.current = false;
        setIsLoadingMore(false);
      }
    }
  }, [cursor, isLoading]);

  useEffect(() => {
    if (isFocused) void load();
    return () => {
      requestId.current += 1;
      loadingMore.current = false;
    };
  }, [isFocused, load]);

  return {
    items,
    isLoading,
    isLoadingMore,
    error,
    loadMoreError,
    hasMore: Boolean(cursor),
    load,
    loadMore,
  };
}
