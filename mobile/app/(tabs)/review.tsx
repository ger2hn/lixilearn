import { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  SafeAreaView,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useIsFocused } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import Header from "@/components/ui/Header";
import FlashcardCard from "@/components/review/FlashcardCard";
import RecommendedReviewList from "@/components/review/RecommendedReviewList";
import ReviewRatingButtons from "@/components/review/ReviewRatingButtons";
import { reviewStyles as styles } from "@/components/review/reviewStyles";
import { getAllVocabularyData } from "@/data/vocabulary";
import { theme } from "@/constants/theme";
import {
  api,
  type SubmitReviewInput,
  type WordProgress,
} from "@/services/api";
import { orderByRecommendation } from "@/services/recommendation-order";
import type { VocabularyWord } from "@/types/vocabulary";
import { strings } from "@/constants/strings";

interface ReviewItem {
  progress: WordProgress;
  word: VocabularyWord;
}

const REVIEW_LIMIT = 20;

export default function ReviewScreen() {
  const [reviewItems, setReviewItems] = useState<ReviewItem[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [recommendationError, setRecommendationError] = useState<string | null>(
    null,
  );
  const [isModelRanked, setIsModelRanked] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const startedAt = useRef(Date.now());
  const loadRequestId = useRef(0);
  const isFocused = useIsFocused();

  const loadDueReviews = useCallback(async () => {
    const requestId = ++loadRequestId.current;
    setIsLoading(true);
    setLoadError(null);
    setRecommendationError(null);
    setSubmitError(null);
    try {
      const [dueProgress, recommendationResult] = await Promise.all([
        api.getReviewDue(REVIEW_LIMIT),
        api.getRecommendations().then(
          (items) => ({ items, error: null }),
          (error: unknown) => ({
            items: null,
            error:
              error instanceof Error
                ? error.message
                : "Không thể tải gợi ý ôn tập.",
          }),
        ),
      ]);
      if (requestId !== loadRequestId.current) return;
      const recommendations = recommendationResult.items ?? [];
      setRecommendationError(recommendationResult.error);
      setIsModelRanked(
        recommendations.some(
          ({ probability }) => typeof probability === "number",
        ),
      );
      const orderedProgress = orderByRecommendation(
        dueProgress,
        recommendations,
      );
      const wordsById = new Map(
        getAllVocabularyData().allWords.map((word) => [word.id, word]),
      );
      const unknownWordIds = orderedProgress
        .filter((progress) => !wordsById.has(progress.wordId))
        .map((progress) => progress.wordId);
      if (unknownWordIds.length > 0) {
        throw new Error(
          strings.review.unknownWords(unknownWordIds.length),
        );
      }

      setReviewItems(
        orderedProgress.map((progress) => {
          const word = wordsById.get(progress.wordId);
          if (!word) {
            throw new Error(
              strings.review.unknownWord(progress.wordId),
            );
          }
          return { progress, word };
        }),
      );
      setCurrentIndex(0);
      setIsFlipped(false);
      startedAt.current = Date.now();
    } catch (error) {
      if (requestId !== loadRequestId.current) return;
      setLoadError(
        error instanceof Error ? error.message : strings.review.loadFailed,
      );
    } finally {
      if (requestId === loadRequestId.current) {
        setIsLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    if (isFocused) {
      void loadDueReviews();
    }
    return () => {
      loadRequestId.current += 1;
    };
  }, [isFocused, loadDueReviews]);

  const currentItem = reviewItems[currentIndex];
  useEffect(() => {
    if (currentItem) {
      startedAt.current = Date.now();
      setIsFlipped(false);
      setSubmitError(null);
    }
  }, [currentItem?.word.id]);

  const handleRate = async (quality: SubmitReviewInput["quality"]) => {
    if (!currentItem || isSubmitting) {
      return;
    }
    setIsSubmitting(true);
    setSubmitError(null);
    try {
      await api.submitReview({
        wordId: currentItem.progress.wordId,
        quality,
        responseTimeMs: Math.max(0, Date.now() - startedAt.current),
        tzOffsetMinutes: new Date().getTimezoneOffset(),
      });
      setCurrentIndex((index) => index + 1);
      setIsFlipped(false);
    } catch (error) {
      setSubmitError(
        error instanceof Error ? error.message : strings.review.submitFailed,
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const completed = reviewItems.length > 0 && currentIndex >= reviewItems.length;

  return (
    <SafeAreaView style={styles.safeArea}>
      <Header
        title={strings.tabs.review}
        showBackButton={false}
        rightIcon={
          <Ionicons
            name="game-controller-outline"
            size={22}
            color={theme.colors.primary}
          />
        }
        onRightPress={() => router.push("/game")}
      />
      {isLoading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text style={styles.message}>{strings.review.loading}</Text>
        </View>
      ) : loadError ? (
        <View style={styles.centered}>
          <Text accessibilityRole="alert" style={styles.error}>
            {loadError}
          </Text>
          <TouchableOpacity
            accessibilityRole="button"
            style={styles.actionButton}
            onPress={() => void loadDueReviews()}
          >
            <Text style={styles.actionButtonText}>{strings.common.retry}</Text>
          </TouchableOpacity>
        </View>
      ) : reviewItems.length === 0 ? (
        <View style={styles.centered}>
          <Ionicons
            name="checkmark-circle-outline"
            size={48}
            color={theme.colors.success}
          />
          <Text style={styles.message}>{strings.review.noDueWords}</Text>
        </View>
      ) : completed ? (
        <View style={styles.centered}>
          <Ionicons
            name="checkmark-circle-outline"
            size={56}
            color={theme.colors.success}
          />
          <Text style={styles.message}>
            {strings.review.completed(reviewItems.length)}
          </Text>
          <TouchableOpacity
            accessibilityRole="button"
            style={styles.actionButton}
            onPress={() => void loadDueReviews()}
          >
            <Text style={styles.actionButtonText}>{strings.review.refresh}</Text>
          </TouchableOpacity>
        </View>
      ) : currentItem ? (
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          <RecommendedReviewList
            words={reviewItems
              .slice(currentIndex, currentIndex + 3)
              .map(({ word }) => word)}
            isModelRanked={isModelRanked}
            error={recommendationError}
          />
          <Text style={styles.progressLabel}>
            {strings.review.card(currentIndex + 1, reviewItems.length)}
          </Text>
          <FlashcardCard
            word={currentItem.word}
            isFlipped={isFlipped}
            onFlip={() => setIsFlipped((flipped) => !flipped)}
          />
          {isFlipped ? (
            <>
              {submitError ? (
                <Text accessibilityRole="alert" style={styles.error}>
                  {submitError}
                </Text>
              ) : null}
              <ReviewRatingButtons
                disabled={isSubmitting}
                onRate={handleRate}
              />
              {isSubmitting ? (
                <ActivityIndicator
                  style={styles.message}
                  color={theme.colors.primary}
                />
              ) : null}
            </>
          ) : null}
        </ScrollView>
      ) : null}
    </SafeAreaView>
  );
}
