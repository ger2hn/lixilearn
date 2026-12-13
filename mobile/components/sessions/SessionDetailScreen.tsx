import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router, useLocalSearchParams, type Href } from "expo-router";
import Header from "@/components/ui/Header";
import { api, type QuestionSession } from "@/services/api";
import { strings } from "@/constants/strings";
import { theme } from "@/constants/theme";
import { deleteSessionWithCallbacks } from "@/services/session-deletion";
import { sessionStyles as styles } from "./sessionStyles";
import ConfirmDialog from "@/components/ui/ConfirmDialog";

export default function SessionDetailScreen() {
  const params = useLocalSearchParams<{ sessionId?: string }>();
  const sessionId = typeof params.sessionId === "string" ? params.sessionId : "";
  const [session, setSession] = useState<QuestionSession | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const load = useCallback(async () => {
    if (!sessionId) {
      setError(strings.sessions.notFound);
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
      setSession(await api.getSession(sessionId));
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : strings.sessions.loadDetailFailed);
    } finally {
      setIsLoading(false);
    }
  }, [sessionId]);

  useEffect(() => {
    void load();
  }, [load]);

  const deleteSession = async (): Promise<void> => {
    setIsDeleting(true);
    setError(null);
    try {
      await deleteSessionWithCallbacks(
        sessionId,
        api.deleteSession,
        () => router.replace({ pathname: "/sessions", params: { notice: "deleted" } } as Href),
        () => {
          setError(strings.sessions.deleteFailed);
        },
      );
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <SafeAreaView style={styles.screen}>
      <Header title={strings.sessions.detailTitle} />
      {isLoading ? (
        <View style={styles.state}>
          <ActivityIndicator color={theme.colors.primary} />
          <Text style={styles.stateText}>{strings.common.loading}</Text>
        </View>
      ) : error && !session ? (
        <View style={styles.state}>
          <Text accessibilityRole="alert" style={styles.error}>{error}</Text>
          <TouchableOpacity style={styles.action} onPress={() => void load()}>
            <Text style={styles.actionText}>{strings.common.retry}</Text>
          </TouchableOpacity>
        </View>
      ) : session ? (
        <>
          <ScrollView contentContainerStyle={styles.listContent}>
            <Text style={styles.cardTitle}>{session.title}</Text>
            <Text style={styles.meta}>
              {new Date(session.createdAt).toLocaleString("vi-VN", {
                day: "numeric",
                month: "long",
                year: "numeric",
                hour: "2-digit",
                minute: "2-digit",
              })}
            </Text>
            <Text style={styles.score}>{strings.sessions.score(session.correctCount, session.total)}</Text>
            {session.questions.map((question, index) => (
              <View key={question.questionId ?? question.wordId} style={styles.questionCard}>
                <Text style={styles.questionTitle}>{strings.sessions.questionNumber(index + 1)}</Text>
                {question.passage ? <Text style={styles.passage}>{question.passage}</Text> : null}
                <Text style={styles.prompt}>{question.prompt}</Text>
                {question.options.length > 0 ? (
                  <Text style={styles.detailText}>{question.options.join(" · ")}</Text>
                ) : null}
                <Text style={styles.detailLabel}>{strings.sessions.yourAnswer}</Text>
                <Text style={[styles.detailText, question.correct ? styles.correct : styles.incorrect]}>
                  {question.userAnswer || strings.sessions.noAnswer}
                </Text>
                <Text style={styles.detailLabel}>{strings.sessions.correctAnswer}</Text>
                <Text style={styles.detailText}>{question.correctAnswer}</Text>
                <Text style={styles.detailLabel}>{strings.sessions.explanation}</Text>
                <Text style={styles.detailText}>{question.explanationVi ?? question.explanation}</Text>
              </View>
            ))}
          </ScrollView>
          <View style={styles.buttonRow}>
            {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
            <TouchableOpacity
              accessibilityRole="button"
              style={styles.action}
              onPress={() => router.push({ pathname: "/game", params: { replaySessionId: session.id } })}
              disabled={isDeleting}
            >
              <Text style={styles.actionText}>{strings.sessions.redo}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              accessibilityRole="button"
              style={styles.secondaryAction}
              onPress={() => setConfirmingDelete(true)}
              disabled={isDeleting}
            >
              {isDeleting ? (
                <ActivityIndicator color={theme.colors.primary} />
              ) : (
                <Text style={styles.secondaryActionText}>{strings.sessions.delete}</Text>
              )}
            </TouchableOpacity>
          </View>
        </>
      ) : (
        <View style={styles.state}>
          <Text style={styles.stateText}>{strings.sessions.notFound}</Text>
        </View>
      )}
      <ConfirmDialog
        visible={confirmingDelete}
        title={strings.sessions.confirmDeleteTitle}
        message={strings.sessions.confirmDeleteMessage}
        confirmLabel={strings.sessions.confirmDelete}
        cancelLabel={strings.common.cancel}
        onCancel={() => setConfirmingDelete(false)}
        onConfirm={() => { setConfirmingDelete(false); void deleteSession(); }}
      />
    </SafeAreaView>
  );
}
