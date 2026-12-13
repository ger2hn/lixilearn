import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, ScrollView, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams } from "expo-router";
import Header from "@/components/ui/Header";
import { api, type PlacementDetail } from "@/services/api";
import { strings } from "@/constants/strings";
import { theme } from "@/constants/theme";
import { sessionStyles as styles } from "./sessionStyles";

export default function PlacementHistoryDetailScreen() {
  const params = useLocalSearchParams<{ placementId?: string }>();
  const placementId = typeof params.placementId === "string" ? params.placementId : "";
  const [detail, setDetail] = useState<PlacementDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!placementId) {
      setError(strings.sessions.placementDetailLoadFailed);
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
      setDetail(await api.getPlacement(placementId));
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : strings.sessions.placementDetailLoadFailed);
    } finally {
      setIsLoading(false);
    }
  }, [placementId]);

  useEffect(() => { void load(); }, [load]);

  return (
    <SafeAreaView style={styles.screen}>
      <Header title={strings.sessions.placementDetailTitle} />
      {isLoading ? (
        <View style={styles.state}><ActivityIndicator color={theme.colors.primary} /><Text style={styles.stateText}>{strings.common.loading}</Text></View>
      ) : error && !detail ? (
        <View style={styles.state}><Text accessibilityRole="alert" style={styles.error}>{error}</Text><TouchableOpacity style={styles.action} onPress={() => void load()}><Text style={styles.actionText}>{strings.common.retry}</Text></TouchableOpacity></View>
      ) : detail ? (
        <ScrollView contentContainerStyle={styles.listContent}>
          <Text style={styles.cardTitle}>{detail.currentLevel ? strings.onboarding.levelResult(detail.currentLevel.toUpperCase()) : strings.sessions.placementInProgress}</Text>
          {detail.createdAt ? <Text style={styles.meta}>{new Date(detail.createdAt).toLocaleString("vi-VN", { dateStyle: "medium", timeStyle: "short" })}</Text> : null}
          {detail.questions.map((question, index) => (
            <View key={question.questionId} style={styles.questionCard}>
              <Text style={styles.questionTitle}>{strings.sessions.questionNumber(index + 1)} · {strings.sessions.level(question.level.toUpperCase())}</Text>
              {question.passage ? <Text style={styles.passage}>{question.passage}</Text> : null}
              <Text style={styles.prompt}>{question.prompt}</Text>
              {question.options.length ? <Text style={styles.detailText}>{question.options.join(" · ")}</Text> : null}
              <Text style={styles.detailLabel}>{strings.sessions.yourAnswer}</Text>
              <Text style={[styles.detailText, question.correct === undefined ? undefined : question.correct ? styles.correct : styles.incorrect]}>{question.userAnswer || strings.sessions.placementNoAnswer}</Text>
              <Text style={styles.detailLabel}>{strings.sessions.correctAnswer}</Text>
              <Text style={styles.detailText}>{question.correctAnswer ?? strings.sessions.placementNoAnswer}</Text>
              <Text style={styles.detailLabel}>{strings.sessions.explanation}</Text>
              <Text style={styles.detailText}>{question.explanationVi ?? strings.sessions.placementNoExplanation}</Text>
            </View>
          ))}
        </ScrollView>
      ) : (
        <View style={styles.state}><Text style={styles.stateText}>{strings.sessions.notFound}</Text></View>
      )}
    </SafeAreaView>
  );
}
