import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useIsFocused } from "@react-navigation/native";
import { getAllVocabularyData } from "@/data/vocabulary";
import { api, type Lesson, type Recommendation, type WordProgress } from "@/services/api";
import {
  getGrammarBookmarks,
  parseSavedGrammarItems,
} from "@/services/grammar-bookmarks";
import { orderByRecommendation } from "@/services/recommendation-order";
import { strings } from "@/constants/strings";

export function useReviewSources() {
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

  const savedGrammarItems = useMemo(
    () => parseSavedGrammarItems(grammarBookmarkIds),
    [grammarBookmarkIds],
  );
  const savedGrammarLessons = useMemo(() => {
    const savedTenseIds = new Set(
      savedGrammarItems.filter((item) => item.kind === "tense").map((item) => item.id),
    );
    return lessons.filter((lesson) => savedTenseIds.has(lesson.id));
  }, [lessons, savedGrammarItems]);
  const orderedDue = useMemo(
    () => orderByRecommendation(dueItems, recommendations),
    [dueItems, recommendations],
  );
  const recommendedWords = orderedDue.slice(0, 3).flatMap((progress) => {
    const word = wordsById.get(progress.wordId);
    return word ? [word] : [];
  });

  return {
    dueItems,
    savedWordItems,
    grammarBookmarkIds,
    savedGrammarItems,
    lessons,
    savedGrammarLessons,
    recommendations,
    recommendationError,
    recommendedWords,
    vocabularyCount: wordsById.size,
    selectedLessonId,
    setSelectedLessonId,
    isLoading,
    loadError,
    loadSources,
  };
}
