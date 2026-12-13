import { useMemo, useState } from "react";
import {
  ActivityIndicator,
  SectionList,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router, useLocalSearchParams } from "expo-router";
import Header from "@/components/ui/Header";
import { useQuestionSessions } from "@/hooks/useQuestionSessions";
import { strings } from "@/constants/strings";
import { theme } from "@/constants/theme";
import type { QuestionSessionSummary } from "@/services/api";
import { sessionStyles as styles } from "./sessionStyles";
import PlacementHistoryList from "./PlacementHistoryList";

interface SessionDay {
  title: string;
  data: QuestionSessionSummary[];
}

function dayTitle(isoDate: string): string {
  const date = new Date(isoDate);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  if (date.toDateString() === today.toDateString()) return strings.sessions.dateToday;
  if (date.toDateString() === yesterday.toDateString()) return strings.sessions.dateYesterday;
  return date.toLocaleDateString("vi-VN", { day: "numeric", month: "long", year: "numeric" });
}

function sourceLabel(source: QuestionSessionSummary["source"]): string {
  if (source === "vocab") return strings.sessions.sourceVocabulary;
  if (source === "ai") return strings.sessions.sourceAi;
  return strings.sessions.sourceGrammar;
}

export default function SessionsListScreen() {
  const params = useLocalSearchParams<{ notice?: string }>();
  const [activeTab, setActiveTab] = useState<"sessions" | "placement">("sessions");
  const sessions = useQuestionSessions();
  const sections = useMemo<SessionDay[]>(() => {
    const groups = new Map<string, QuestionSessionSummary[]>();
    for (const item of sessions.items) {
      const key = new Date(item.createdAt).toDateString();
      groups.set(key, [...(groups.get(key) ?? []), item]);
    }
    return [...groups.values()].map((data) => ({
      title: dayTitle(data[0].createdAt),
      data,
    }));
  }, [sessions.items]);

  return (
    <SafeAreaView style={styles.screen}>
      <Header title={strings.sessions.title} />
      <View style={styles.tabs}>
        <TouchableOpacity accessibilityRole="tab" accessibilityState={{ selected: activeTab === "sessions" }} style={[styles.tab, activeTab === "sessions" && styles.activeTab]} onPress={() => setActiveTab("sessions")}>
          <Text style={[styles.tabText, activeTab === "sessions" && styles.activeTabText]}>{strings.sessions.questionSetsTab}</Text>
        </TouchableOpacity>
        <TouchableOpacity accessibilityRole="tab" accessibilityState={{ selected: activeTab === "placement" }} style={[styles.tab, activeTab === "placement" && styles.activeTab]} onPress={() => setActiveTab("placement")}>
          <Text style={[styles.tabText, activeTab === "placement" && styles.activeTabText]}>{strings.sessions.placementTestsTab}</Text>
        </TouchableOpacity>
      </View>
      {activeTab === "placement" ? <PlacementHistoryList /> : (
        <>
          {params.notice === "deleted" ? <Text style={styles.stateText}>{strings.sessions.deleteSuccessNotice}</Text> : null}
          {sessions.isLoading && sessions.items.length === 0 ? (
            <View style={styles.state}><ActivityIndicator color={theme.colors.primary} /><Text style={styles.stateText}>{strings.common.loading}</Text></View>
          ) : sessions.error && sessions.items.length === 0 ? (
            <View style={styles.state}><Text accessibilityRole="alert" style={styles.error}>{sessions.error}</Text><TouchableOpacity style={styles.action} onPress={() => void sessions.load()}><Text style={styles.actionText}>{strings.common.retry}</Text></TouchableOpacity></View>
          ) : sessions.items.length === 0 ? (
            <View style={styles.state}><Text style={styles.stateText}>{strings.sessions.empty}</Text></View>
          ) : (
            <SectionList
              sections={sections}
              keyExtractor={(item) => item.id}
              contentContainerStyle={styles.listContent}
              renderSectionHeader={({ section }) => <Text style={styles.sectionHeading}>{section.title}</Text>}
              renderItem={({ item }) => (
                <TouchableOpacity accessibilityRole="button" style={styles.card} onPress={() => router.push({ pathname: "/sessions/[sessionId]", params: { sessionId: item.id } })}>
                  <Text style={styles.cardTitle}>{item.title}</Text>
                  <Text style={styles.meta}>
                    {sourceLabel(item.source)}
                    {item.level !== undefined ? ` · ${strings.sessions.level(item.level)}` : ""}
                    {` · ${new Date(item.createdAt).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })}`}
                  </Text>
                  <Text style={styles.score}>{strings.sessions.score(item.correctCount, item.total)}{` · ${strings.sessions.correctRate(item.total ? item.correctCount / item.total : 0)}`}</Text>
                </TouchableOpacity>
              )}
              onEndReached={() => void sessions.loadMore()}
              onEndReachedThreshold={0.4}
              ListFooterComponent={
                sessions.isLoadingMore ? <View style={styles.state}><ActivityIndicator color={theme.colors.primary} /><Text style={styles.stateText}>{strings.common.loading}</Text></View>
                  : sessions.loadMoreError ? <TouchableOpacity style={styles.action} onPress={() => void sessions.loadMore()}><Text style={styles.actionText}>{strings.common.retry}</Text></TouchableOpacity>
                    : sessions.hasMore ? <TouchableOpacity style={styles.secondaryAction} onPress={() => void sessions.loadMore()}><Text style={styles.secondaryActionText}>{strings.sessions.loadMore}</Text></TouchableOpacity>
                      : null
              }
            />
          )}
        </>
      )}
    </SafeAreaView>
  );
}
