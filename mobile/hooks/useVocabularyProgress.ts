import { useCallback, useEffect, useRef, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useIsFocused } from "@react-navigation/native";
import { api } from "@/services/api";
import type { VocabularyWord } from "@/types/vocabulary";
import { getAllVocabularyData } from "@/data/vocabulary";

const BOOKMARKED_WORDS_KEY = "@vocabulary_bookmarked_words";

const readLegacyBookmarkIds = (serializedIds: string | null): string[] => {
  if (!serializedIds) {
    return [];
  }
  const parsed: unknown = JSON.parse(serializedIds);
  if (
    !Array.isArray(parsed) ||
    !parsed.every((wordId) => typeof wordId === "string")
  ) {
    throw new Error("Dữ liệu từ đã lưu cũ không hợp lệ.");
  }
  return parsed;
};

export const useVocabularyProgress = () => {
  const [vocabularyData, setVocabularyData] = useState<VocabularyWord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const pendingBookmarkIds = useRef(new Set<string>());
  const isFocused = useIsFocused();

  const loadVocabularyData = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const { allWords, legacyIdToWordId } = getAllVocabularyData();
      const [progress, legacyBookmarkData] = await Promise.all([
        api.getWordProgress(),
        AsyncStorage.getItem(BOOKMARKED_WORDS_KEY),
      ]);
      const progressByWordId = new Map(
        progress.map((item) => [item.wordId, item]),
      );
      const bookmarkedIds = new Set(
        progress.filter((item) => item.bookmarked).map((item) => item.wordId),
      );
      const knownWordIds = new Set(allWords.map((word) => word.id));

      for (const legacyId of readLegacyBookmarkIds(legacyBookmarkData)) {
        const wordId = legacyIdToWordId.get(legacyId) ?? legacyId;
        if (knownWordIds.has(wordId) && !bookmarkedIds.has(wordId)) {
          await api.updateWordBookmark(wordId, true);
          bookmarkedIds.add(wordId);
        }
      }

      if (legacyBookmarkData !== null) {
        await AsyncStorage.removeItem(BOOKMARKED_WORDS_KEY);
      }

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
      setLoadError(
        error instanceof Error
          ? error.message
          : "Không thể tải tiến độ từ vựng.",
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isFocused) {
      void loadVocabularyData();
    }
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
