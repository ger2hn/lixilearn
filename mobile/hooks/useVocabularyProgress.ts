import { useCallback, useEffect, useRef, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useIsFocused } from "@react-navigation/native";
import { api } from "@/services/api";
import type { VocabularyWord } from "@/types/vocabulary";
import { getAllVocabularyData } from "@/data/vocabulary";

const BOOKMARKED_WORDS_KEY = "@vocabulary_bookmarked_words";

export const useVocabularyProgress = () => {
  const [vocabularyData, setVocabularyData] = useState<VocabularyWord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const pendingBookmarkIds = useRef(new Set<string>());
  const loadRequestId = useRef(0);
  const discardedLegacyBookmarks = useRef(false);
  const isFocused = useIsFocused();

  const loadVocabularyData = useCallback(async () => {
    const requestId = ++loadRequestId.current;
    setIsLoading(true);
    setLoadError(null);
    try {
      const { allWords } = getAllVocabularyData();
      if (!discardedLegacyBookmarks.current) {
        try {
          await AsyncStorage.removeItem(BOOKMARKED_WORDS_KEY);
        } catch (error) {
          console.warn(
            "[Vocabulary] Không xóa được dữ liệu bookmark legacy trên thiết bị.",
            error,
          );
        }
        discardedLegacyBookmarks.current = true;
      }
      const progress = await api.getWordProgress();
      if (requestId !== loadRequestId.current) return;
      const progressByWordId = new Map(
        progress.map((item) => [item.wordId, item]),
      );
      const bookmarkedIds = new Set(
        progress.filter((item) => item.bookmarked).map((item) => item.wordId),
      );

      setVocabularyData(
        allWords.map((word) => {
          const wordProgress = progressByWordId.get(word.id);
          return {
            ...word,
            status: wordProgress?.status ?? "Unknown",
            starred: bookmarkedIds.has(word.id),
          };
        }),
      );
    } catch (error) {
      if (requestId !== loadRequestId.current) return;
      setLoadError(
        error instanceof Error
          ? error.message
          : "Không thể tải tiến độ từ vựng.",
      );
    } finally {
      if (requestId === loadRequestId.current) {
        setIsLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    if (isFocused) {
      void loadVocabularyData();
    }
    return () => {
      loadRequestId.current += 1;
    };
  }, [isFocused, loadVocabularyData]);

  const toggleBookmark = useCallback(
    async (wordId: string) => {
      if (pendingBookmarkIds.current.has(wordId)) {
        return;
      }

      const word = vocabularyData.find((item) => item.id === wordId);
      if (!word) {
        return;
      }

      const bookmarked = !word.starred;
      pendingBookmarkIds.current.add(wordId);
      setActionError(null);
      setVocabularyData((previous) =>
        previous.map((item) =>
          item.id === wordId ? { ...item, starred: bookmarked } : item,
        ),
      );

      try {
        await api.updateWordBookmark(wordId, bookmarked);
      } catch (error) {
        setVocabularyData((previous) =>
          previous.map((item) =>
            item.id === wordId ? { ...item, starred: word.starred } : item,
          ),
        );
        setActionError(
          error instanceof Error
            ? error.message
            : "Không thể cập nhật từ đã lưu.",
        );
      } finally {
        pendingBookmarkIds.current.delete(wordId);
      }
    },
    [vocabularyData],
  );

  return {
    vocabularyData,
    isLoading,
    loadError,
    actionError,
    loadVocabularyData,
    toggleBookmark,
  };
};
