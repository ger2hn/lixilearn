import { useEffect, useRef, useState } from "react";
import { router } from "expo-router";
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import Header from "@/components/ui/Header";
import FlashcardCard from "@/components/review/FlashcardCard";
import ReviewPracticeHub from "@/components/review/ReviewPracticeHub";
import ReviewRatingButtons from "@/components/review/ReviewRatingButtons";
import { reviewStyles as styles } from "@/components/review/reviewStyles";
import { getAllVocabularyData } from "@/data/vocabulary";
import { theme } from "@/constants/theme";
import { api, type SubmitReviewInput, type WordProgress } from "@/services/api";
import type { VocabularyWord } from "@/types/vocabulary";
import { strings } from "@/constants/strings";

interface ReviewItem {
  progress: WordProgress;
  word: VocabularyWord;
}

export default function ReviewScreen() {
  const [reviewItems, setReviewItems] = useState<ReviewItem[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isFlashcardMode, setIsFlashcardMode] = useState(false);
  const [isMenuVisible, setIsMenuVisible] = useState(false);
  const startedAt = useRef(Date.now());

  const startFlashcards = (progressItems: WordProgress[]): void => {
    const wordsById = new Map(
      getAllVocabularyData().allWords.map((word) => [word.id, word]),
    );
    const items = progressItems.flatMap((progress) => {
      const word = wordsById.get(progress.wordId);
      return word ? [{ progress, word }] : [];
    });
    setReviewItems(items);
    setCurrentIndex(0);
    setIsFlipped(false);
    setSubmitError(null);
    startedAt.current = Date.now();
    setIsFlashcardMode(true);
  };

  const handleRate = async (quality: SubmitReviewInput["quality"]): Promise<void> => {
    const currentItem = reviewItems[currentIndex];
    if (!currentItem || isSubmitting) return;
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

  const currentItem = reviewItems[currentIndex];
  const completed = reviewItems.length > 0 && currentIndex >= reviewItems.length;

  useEffect(() => {
    if (!currentItem) return;
    startedAt.current = Date.now();
    setIsFlipped(false);
    setSubmitError(null);
  }, [currentItem?.word.id]);

  return (
    <SafeAreaView edges={["top", "left", "right"]} style={styles.safeArea}>
      <Header
        title={strings.tabs.review}
        showBackButton={false}
        rightIcon={
          isFlashcardMode
            ? <Ionicons name="close" size={22} color={theme.colors.primary} />
            : <Ionicons name="ellipsis-horizontal" size={22} color={theme.colors.primary} />
        }
        onRightPress={() => isFlashcardMode ? setIsFlashcardMode(false) : setIsMenuVisible(true)}
      />
      <Modal visible={isMenuVisible} transparent animationType="fade" onRequestClose={() => setIsMenuVisible(false)}>
        <View style={styles.menuOverlay}>
          <Pressable style={styles.menuBackdrop} onPress={() => setIsMenuVisible(false)} />
          <View style={styles.menuCard}>
            <Text style={styles.menuTitle}>{strings.review.menuTitle}</Text>
            <TouchableOpacity accessibilityRole="button" style={styles.menuOption} onPress={() => { setIsMenuVisible(false); router.push("/roadmaps"); }}>
              <Text style={styles.menuOptionText}>{strings.roadmaps.menuTitle}</Text>
            </TouchableOpacity>
            <TouchableOpacity accessibilityRole="button" style={styles.menuOption} onPress={() => { setIsMenuVisible(false); router.push("/sessions"); }}>
              <Text style={styles.menuOptionText}>{strings.sessions.title}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
      {!isFlashcardMode ? (
        <ReviewPracticeHub onStartFlashcards={startFlashcards} />
      ) : completed ? (
        <View style={styles.centered}>
          <Ionicons name="checkmark-circle-outline" size={56} color={theme.colors.success} />
          <Text style={styles.message}>
            {strings.review.completed(reviewItems.length)}
          </Text>
          <TouchableOpacity
            accessibilityRole="button"
            style={styles.actionButton}
            onPress={() => setIsFlashcardMode(false)}
          >
            <Text style={styles.actionButtonText}>{strings.review.backToSources}</Text>
          </TouchableOpacity>
        </View>
      ) : currentItem ? (
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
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
              <ReviewRatingButtons disabled={isSubmitting} onRate={handleRate} />
              {isSubmitting ? (
                <ActivityIndicator style={styles.message} color={theme.colors.primary} />
              ) : null}
            </>
          ) : null}
        </ScrollView>
      ) : (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text style={styles.message}>{strings.common.loading}</Text>
        </View>
      )}
    </SafeAreaView>
  );
}
