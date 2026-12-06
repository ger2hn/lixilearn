import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { router } from "expo-router";
import RecommendedReviewList from "@/components/review/RecommendedReviewList";
import PracticeSourcePicker, {
  type PracticeMode,
  type PracticeSource,
} from "@/components/review/PracticeSourcePicker";
import { reviewStyles as styles } from "@/components/review/reviewStyles";
import { useReviewSources } from "@/hooks/useReviewSources";
import {
  api,
  type PracticeGenerateGameType,
  type PracticeGenerateSource,
  type WordProgress,
} from "@/services/api";
import { saveGeneratedPracticeSession } from "@/services/generated-practice-session";
import { strings } from "@/constants/strings";
import { theme } from "@/constants/theme";

interface ReviewPracticeHubProps {
  onStartFlashcards: (items: WordProgress[]) => void;
}

export default function ReviewPracticeHub({
  onStartFlashcards,
}: ReviewPracticeHubProps) {
  const [source, setSource] = useState<PracticeSource>("random");
  const [mode, setMode] = useState<PracticeMode>("multiple_choice");
  const [aiSource, setAiSource] = useState<PracticeGenerateSource>("weak");
  const [aiCount, setAiCount] = useState(5);
  const [aiGameTypes, setAiGameTypes] = useState<PracticeGenerateGameType[]>([
    "multiple_choice",
    "fill_blank",
    "reading",
  ]);
  const [isGeneratingAi, setIsGeneratingAi] = useState(false);
  const [aiGenerateError, setAiGenerateError] = useState<string | null>(null);
  const {
    dueItems,
    savedWordItems,
    grammarBookmarkIds,
    savedGrammarItems,
    lessons,
    savedGrammarLessons,
    recommendations,
    recommendationError,
    recommendedWords,
    vocabularyCount,
    selectedLessonId,
    setSelectedLessonId,
    isLoading,
    loadError,
    loadSources,
  } = useReviewSources();

  const selectedProgress = source === "saved_vocabulary" ? savedWordItems : dueItems;
  const selectableLessons = source === "saved_grammar" ? savedGrammarLessons : lessons;
  const selectedLesson = selectableLessons.find((lesson) => lesson.id === selectedLessonId);
  const flashcardSource = source === "saved_vocabulary" || source === "random";
  const isAiMode = source === "ai_generate";
  const aiReady =
    aiGameTypes.length > 0 &&
    (aiSource !== "saved" || savedGrammarItems.length > 0) &&
    (aiSource !== "topic" || Boolean(selectedLesson));
  const selectedSourceHasItems = isAiMode
    ? aiReady
    : source === "grammar_lesson" || source === "saved_grammar"
      ? Boolean(selectedLesson)
      : source === "saved_vocabulary"
        ? savedWordItems.length > 0
        : mode === "flashcard"
          ? dueItems.length > 0
          : vocabularyCount > 0;
  const canStart = !isLoading && !loadError && !isGeneratingAi && selectedSourceHasItems &&
    (isAiMode || mode !== "flashcard" || flashcardSource);

  const toggleAiGameType = (target: PracticeGenerateGameType): void => {
    setAiGenerateError(null);
    setAiGameTypes((current) =>
      current.includes(target)
        ? current.filter((item) => item !== target)
        : [...current, target],
    );
  };

  const chooseSource = (nextSource: PracticeSource): void => {
    setAiGenerateError(null);
    setSource(nextSource);
    if (nextSource === "grammar_lesson" || nextSource === "saved_grammar") {
      const nextLessons = nextSource === "saved_grammar" ? savedGrammarLessons : lessons;
      setSelectedLessonId((current) =>
        nextLessons.some((lesson) => lesson.id === current)
          ? current
          : nextLessons[0]?.id ?? "",
      );
      if (mode === "flashcard") setMode("multiple_choice");
    }
  };

  const startPractice = async (): Promise<void> => {
    if (!canStart) return;
    if (isAiMode) {
      setIsGeneratingAi(true);
      setAiGenerateError(null);
      try {
        const result = await api.generatePractice({
          source: aiSource,
          ...((aiSource === "saved" || aiSource === "mixed") && savedGrammarItems.length > 0
            ? { savedItems: savedGrammarItems }
            : {}),
          ...(aiSource === "topic" && selectedLesson ? { lessonId: selectedLesson.id } : {}),
          count: aiCount,
          gameTypes: aiGameTypes,
        });
        if (result.questions.length === 0) {
          setAiGenerateError(strings.review.aiGenerateFailed);
          return;
        }
        router.push({ pathname: "/game", params: { aiSessionId: saveGeneratedPracticeSession(result) } });
      } catch (error) {
        setAiGenerateError(
          error instanceof Error ? error.message : strings.review.aiGenerateFailed,
        );
      } finally {
        setIsGeneratingAi(false);
      }
      return;
    }
    if (mode === "flashcard") {
      onStartFlashcards(selectedProgress.slice(0, 20));
      return;
    }
    const grammarSource = source === "saved_grammar" || source === "grammar_lesson";
    router.push({
      pathname: "/game",
      params: {
        skill: grammarSource ? "grammar" : "vocabulary",
        source,
        gameType: mode,
        ...(grammarSource && selectedLesson ? { lessonId: selectedLesson.id } : {}),
      },
    });
  };

  if (isLoading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" />
        <Text style={styles.message}>{strings.review.loading}</Text>
      </View>
    );
  }
  if (loadError) {
    return (
      <View style={styles.centered}>
        <Text accessibilityRole="alert" style={styles.error}>{loadError}</Text>
        <TouchableOpacity style={styles.actionButton} onPress={() => void loadSources()}>
          <Text style={styles.actionButtonText}>{strings.common.retry}</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <ScrollView style={styles.hubScroll} contentContainerStyle={styles.hubContent}>
      {recommendedWords.length > 0 ? (
        <RecommendedReviewList
          words={recommendedWords}
          isModelRanked={recommendations.some(({ probability }) => typeof probability === "number")}
          error={recommendationError}
        />
      ) : (
        <View style={styles.recommendationEmpty}>
          <Text style={styles.hubSectionTitle}>{strings.review.reviewFirst}</Text>
          <Text style={styles.helperText}>{strings.review.noRecommendations}</Text>
        </View>
      )}
      <PracticeSourcePicker
        source={source}
        mode={mode}
        lessons={lessons}
        savedGrammarLessons={savedGrammarLessons}
        selectedLessonId={selectedLessonId}
        aiSource={aiSource}
        aiCount={aiCount}
        aiGameTypes={aiGameTypes}
        onChooseSource={chooseSource}
        onChooseMode={setMode}
        onChooseLesson={setSelectedLessonId}
        onChooseAiSource={(next) => {
          setAiGenerateError(null);
          setAiSource(next);
        }}
        onChooseAiCount={setAiCount}
        onToggleAiGameType={toggleAiGameType}
      />

      {isAiMode && aiGameTypes.length === 0 ? (
        <Text style={styles.sourceError}>{strings.review.noAiGameTypeSelected}</Text>
      ) : isAiMode && aiSource === "saved" && savedGrammarItems.length === 0 ? (
        <Text style={styles.sourceError}>{strings.review.noSavedGrammarForAi}</Text>
      ) : !selectedSourceHasItems ? (
        <Text style={styles.sourceError}>
          {source === "random" && mode === "flashcard"
            ? strings.review.noDueWords
            : source === "saved_grammar" && grammarBookmarkIds.length > 0
              ? strings.review.noSavedGrammarLessons
              : strings.review.noSourceItems}
        </Text>
      ) : !isAiMode && mode === "flashcard" && !flashcardSource ? (
        <Text style={styles.helperText}>{strings.review.flashcardVocabularyOnly}</Text>
      ) : null}
      {aiGenerateError ? (
        <Text accessibilityRole="alert" style={styles.error}>{aiGenerateError}</Text>
      ) : null}
      {recommendationError ? (
        <Text style={styles.helperText}>{strings.review.recommendationFallback}</Text>
      ) : null}

      <TouchableOpacity
        accessibilityRole="button"
        style={[styles.actionButton, !canStart && styles.disabled]}
        disabled={!canStart}
        onPress={() => void startPractice()}
      >
        {isGeneratingAi ? (
          <View style={styles.generatingRow}>
            <ActivityIndicator color={theme.colors.white} />
            <Text style={styles.actionButtonText}>{strings.review.generatingAi}</Text>
          </View>
        ) : (
          <Text style={styles.actionButtonText}>{strings.review.beginPractice}</Text>
        )}
      </TouchableOpacity>
    </ScrollView>
  );
}
