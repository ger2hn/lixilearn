import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useIsFocused } from "@react-navigation/native";
import { router } from "expo-router";
import RecommendedReviewList from "@/components/review/RecommendedReviewList";
import PracticeSourcePicker, {
  type PracticeMode,
  type PracticeSource,
} from "@/components/review/PracticeSourcePicker";
import { reviewStyles as styles } from "@/components/review/reviewStyles";
import { getAllVocabularyData } from "@/data/vocabulary";
import { api, type Lesson, type Recommendation, type WordProgress } from "@/services/api";
import { getGrammarBookmarks } from "@/services/grammar-bookmarks";
import { orderByRecommendation } from "@/services/recommendation-order";
import { strings } from "@/constants/strings";

interface ReviewPracticeHubProps {
  onStartFlashcards: (items: WordProgress[]) => void;
}

export default function ReviewPracticeHub({
  onStartFlashcards,
}: ReviewPracticeHubProps) {
  const [source, setSource] = useState<PracticeSource>("due");
  const [mode, setMode] = useState<PracticeMode>("flashcard");
  const [dueItems, setDueItems] = useState<WordProgress[]>([]);
  const [savedWordItems, setSavedWordItems] = useState<WordProgress[]>([]);
  const [grammarBookmarkIds, setGrammarBookmarkIds] = useState<string[]>([]);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [recommendationError, setRecommendationError] = useState<string | null>(null);
  const [selectedLessonId, setSelectedLessonId] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const loadRequestId = useRef(0);
  const isFocused = useIsFocused();
  const wordsById = useMemo(
    () => new Map(getAllVocabularyData().allWords.map((word) => [word.id, word])),
    [],
  );

  const loadSources = useCallback(async (): Promise<void> => {
    const requestId = ++loadRequestId.current;
    setIsLoading(true);
    setLoadError(null);
    try {
      const [due, progress, bookmarks, grammarLessons] = await Promise.all([
        api.getReviewDue(50),
        api.getWordProgress(),
        getGrammarBookmarks(),
        api.getLessons({ skill: "grammar" }),
      ]);
      if (requestId !== loadRequestId.current) return;
      setDueItems(due.filter((item) => wordsById.has(item.wordId)));
      setSavedWordItems(
        progress.filter((item) => item.bookmarked && wordsById.has(item.wordId)),
      );
      setGrammarBookmarkIds(bookmarks);
      setLessons(grammarLessons);
      setSelectedLessonId((current) =>
        grammarLessons.some((lesson) => lesson.id === current)
          ? current
          : grammarLessons[0]?.id ?? "",
      );

      try {
        setRecommendations(await api.getRecommendations());
        setRecommendationError(null);
      } catch (error) {
        setRecommendations([]);
        setRecommendationError(
          error instanceof Error ? error.message : strings.review.practiceLoadFailed,
        );
      }
    } catch (error) {
      if (requestId !== loadRequestId.current) return;
      setLoadError(
        error instanceof Error ? error.message : strings.review.practiceLoadFailed,
      );
    } finally {
      if (requestId === loadRequestId.current) setIsLoading(false);
    }
  }, [wordsById]);

  useEffect(() => {
    if (isFocused) void loadSources();
    return () => {
      loadRequestId.current += 1;
    };
  }, [isFocused, loadSources]);

  const savedGrammarLessons = useMemo(() => {
    const savedTenseIds = new Set(
      grammarBookmarkIds
        .filter((id) => id.startsWith("tense:"))
        .map((id) => id.slice("tense:".length)),
    );
    return lessons.filter((lesson) => savedTenseIds.has(lesson.id));
  }, [grammarBookmarkIds, lessons]);
  const orderedDue = useMemo(
    () => orderByRecommendation(dueItems, recommendations),
    [dueItems, recommendations],
  );
  const recommendedWords = orderedDue.slice(0, 3).flatMap((progress) => {
    const word = wordsById.get(progress.wordId);
    return word ? [word] : [];
  });
  const vocabularyCount = wordsById.size;
  const selectedProgress = source === "due" ? dueItems : savedWordItems;
  const selectableLessons = source === "saved_grammar" ? savedGrammarLessons : lessons;
  const selectedLesson = selectableLessons.find((lesson) => lesson.id === selectedLessonId);
  const flashcardSource = source === "due" || source === "saved_vocabulary";
  const sourceCount = source === "due"
    ? dueItems.length
    : source === "saved_vocabulary"
      ? savedWordItems.length
      : source === "saved_grammar"
        ? savedGrammarLessons.length
        : source === "grammar_lesson"
          ? lessons.length
          : vocabularyCount;
  const selectedSourceHasItems = source === "grammar_lesson" || source === "saved_grammar"
    ? Boolean(selectedLesson)
    : sourceCount > 0;
  const canStart = !isLoading && !loadError && selectedSourceHasItems &&
    (mode !== "flashcard" || flashcardSource);

  const startPractice = (): void => {
    if (!canStart) return;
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
        ...((source === "grammar_lesson" || source === "saved_grammar") && selectedLesson
          ? { lessonId: selectedLesson.id }
          : {}),
      },
    });
  };

  const chooseSource = (nextSource: PracticeSource): void => {
    setSource(nextSource);
    if (nextSource === "grammar_lesson" || nextSource === "saved_grammar") {
      const nextLessons = nextSource === "saved_grammar" ? savedGrammarLessons : lessons;
      setSelectedLessonId((current) =>
        nextLessons.some((lesson) => lesson.id === current)
          ? current
          : nextLessons[0]?.id ?? "",
      );
      if (mode === "flashcard") setMode("multiple_choice");
    } else if (mode === "flashcard" && nextSource === "random") {
      setMode("multiple_choice");
    }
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
        onChooseSource={chooseSource}
        onChooseMode={setMode}
        onChooseLesson={setSelectedLessonId}
      />

      {!selectedSourceHasItems ? (
        <Text style={styles.sourceError}>
          {source === "saved_grammar" && grammarBookmarkIds.length > 0
            ? strings.review.noSavedGrammarLessons
            : strings.review.noSourceItems}
        </Text>
      ) : mode === "flashcard" && !flashcardSource ? (
        <Text style={styles.helperText}>{strings.review.flashcardVocabularyOnly}</Text>
      ) : null}
      {source === "grammar_lesson" && !selectedLesson ? (
        <Text style={styles.sourceError}>{strings.review.noSourceItems}</Text>
      ) : null}
      {recommendationError ? (
        <Text style={styles.helperText}>{strings.review.recommendationFallback}</Text>
      ) : null}

      <TouchableOpacity
        accessibilityRole="button"
        style={[styles.actionButton, !canStart && styles.disabled]}
        disabled={!canStart}
        onPress={startPractice}
      >
        <Text style={styles.actionButtonText}>{strings.review.beginPractice}</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}
