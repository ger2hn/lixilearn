import { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, FlatList, Text, TouchableOpacity, View } from "react-native";
import { router } from "expo-router";
import { api, type PlacementHistoryItem } from "@/services/api";
import { strings } from "@/constants/strings";
import { theme } from "@/constants/theme";
import { sessionStyles as styles } from "./sessionStyles";

export default function PlacementHistoryList() {
  const [items, setItems] = useState<PlacementHistoryItem[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loadMoreError, setLoadMoreError] = useState(false);
  const requestId = useRef(0);
  const loadingMore = useRef(false);

  const load = useCallback(async () => {
    const currentRequest = ++requestId.current;
    setIsLoading(true);
    setError(null);
    setLoadMoreError(false);
    try {
      const page = await api.getPlacementHistory(20);
      if (currentRequest !== requestId.current) return;
      setItems(page.items);
      setCursor(page.nextCursor);
    } catch (loadError) {
      if (currentRequest === requestId.current) {
        setError(loadError instanceof Error ? loadError.message : strings.sessions.placementLoadFailed);
      }
    } finally {
      if (currentRequest === requestId.current) setIsLoading(false);
    }
  }, []);

  const loadMore = useCallback(async () => {
    if (!cursor || isLoading || loadingMore.current) return;
    loadingMore.current = true;
    setIsLoadingMore(true);
    setLoadMoreError(false);
    const currentRequest = requestId.current;
    try {
      const page = await api.getPlacementHistory(20, cursor);
      if (currentRequest !== requestId.current) return;
      setItems((previous) => {
        const seen = new Set(previous.map((item) => item.id));
        return [...previous, ...page.items.filter((item) => !seen.has(item.id))];
      });
      setCursor(page.nextCursor);
    } catch {
      if (currentRequest === requestId.current) setLoadMoreError(true);
    } finally {
      if (currentRequest === requestId.current) {
        loadingMore.current = false;
        setIsLoadingMore(false);
      }
    }
  }, [cursor, isLoading]);

  useEffect(() => {
    void load();
    return () => { requestId.current += 1; loadingMore.current = false; };
  }, [load]);

  const footer = isLoadingMore ? (
    <View style={styles.state}><ActivityIndicator color={theme.colors.primary} /></View>
  ) : loadMoreError ? (
    <TouchableOpacity style={styles.action} onPress={() => void loadMore()}>
      <Text style={styles.actionText}>{strings.common.retry}</Text>
    </TouchableOpacity>
  ) : cursor ? (
    <TouchableOpacity style={styles.secondaryAction} onPress={() => void loadMore()}>
      <Text style={styles.secondaryActionText}>{strings.sessions.loadMore}</Text>
    </TouchableOpacity>
  ) : null;

  if (isLoading && items.length === 0) {
    return <View style={styles.state}><ActivityIndicator color={theme.colors.primary} /><Text style={styles.stateText}>{strings.common.loading}</Text></View>;
  }
  if (error && items.length === 0) {
    return <View style={styles.state}><Text accessibilityRole="alert" style={styles.error}>{error}</Text><TouchableOpacity style={styles.action} onPress={() => void load()}><Text style={styles.actionText}>{strings.common.retry}</Text></TouchableOpacity></View>;
  }
  if (items.length === 0) {
    return <View style={styles.state}><Text style={styles.stateText}>{strings.sessions.placementEmpty}</Text></View>;
  }

  return (
    <FlatList
      data={items}
      keyExtractor={(item) => item.id}
      contentContainerStyle={styles.listContent}
      onEndReached={() => void loadMore()}
      onEndReachedThreshold={0.4}
      ListFooterComponent={footer}
      renderItem={({ item }) => (
        <TouchableOpacity
          accessibilityRole="button"
          style={styles.card}
          onPress={() => router.push({ pathname: "/sessions/placement/[placementId]", params: { placementId: item.id } })}
        >
          <Text style={styles.cardTitle}>{item.currentLevel ? strings.onboarding.levelResult(item.currentLevel.toUpperCase()) : strings.sessions.placementTestsTab}</Text>
          <Text style={styles.meta}>{item.status === "done" ? strings.sessions.placementDone : strings.sessions.placementInProgress}</Text>
          {item.createdAt ? <Text style={styles.meta}>{new Date(item.createdAt).toLocaleString("vi-VN", { dateStyle: "medium", timeStyle: "short" })}</Text> : null}
          {item.scores ? <Text style={styles.score}>{strings.sessions.score(Object.values(item.scores).reduce((total, score) => total + score.correct, 0), Object.values(item.scores).reduce((total, score) => total + score.total, 0))}</Text> : null}
        </TouchableOpacity>
      )}
    />
  );
}
