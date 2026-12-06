import { useMemo, useState } from "react";
import { SafeAreaView, Text, TouchableOpacity, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import Header from "@/components/ui/Header";
import VocabularyFilterPanel from "@/components/home/VocabularyFilterPanel";
import VocabularyResults from "@/components/home/VocabularyResults";
import { vocabularyStyles as styles } from "@/components/home/vocabularyStyles";
import { useVocabularyProgress } from "@/hooks/useVocabularyProgress";
import { strings } from "@/constants/strings";
import {
  type FilterState,
} from "@/types/vocabulary";

export default function VocabularyScreen() {
  const [searchText, setSearchText] = useState("");
  const [activeFilters, setActiveFilters] = useState<FilterState>({
    letter: "A",
    pos: [],
    status: [],
  });
  const [showSearch, setShowSearch] = useState(false);
  const [showingBookmarks, setShowingBookmarks] = useState(false);
  const {
    vocabularyData,
    isLoading,
    loadError,
    actionError,
    loadVocabularyData,
    toggleBookmark,
  } = useVocabularyProgress();

  const filteredData = useMemo(() => {
    let filtered = [...vocabularyData];

    if (showingBookmarks) {
      filtered = filtered.filter((word) => word.starred);
    } else {
      if (activeFilters.letter) {
        filtered = filtered.filter(
          (word) => word.word.charAt(0).toUpperCase() === activeFilters.letter,
        );
      }

      if (activeFilters.pos.length > 0) {
        filtered = filtered.filter((word) =>
          activeFilters.pos.includes(word.pos),
        );
      }

      if (activeFilters.status.length > 0) {
        filtered = filtered.filter((word) => {
          if (activeFilters.status.includes("Star") && word.starred) {
            return true;
          }
          return activeFilters.status.includes(word.status || "Unknown");
        });
      }
    }

    if (searchText) {
      filtered = filtered.filter((word) =>
        word.word.toLowerCase().includes(searchText.toLowerCase()),
      );
    }

    return filtered.slice(0, 100);
  }, [activeFilters, searchText, showingBookmarks, vocabularyData]);

  const activeFiltersText = showingBookmarks
    ? strings.vocabulary.showingSaved
    : [
        activeFilters.letter && strings.vocabulary.letterSummary(activeFilters.letter),
        activeFilters.pos.length > 0 &&
          strings.vocabulary.posSummary(activeFilters.pos.map((pos) => strings.vocabulary.partOfSpeechNames[pos] ?? pos).join(", ")),
        activeFilters.status.length > 0 &&
          strings.vocabulary.statusSummary(activeFilters.status.map((status) => strings.vocabulary.statusNames[status] ?? status).join(", ")),
      ].filter(Boolean).join(" • ");

  const toggleLetterFilter = (letter: string) => {
    setActiveFilters((previous) => ({ ...previous, letter }));
  };

  const togglePosFilter = (pos: string) => {
    setActiveFilters((previous) => ({
      ...previous,
      pos: previous.pos.includes(pos)
        ? previous.pos.filter((item) => item !== pos)
        : [...previous.pos, pos],
    }));
  };

  const clearFilters = () => {
    setActiveFilters({ letter: "A", pos: [], status: [] });
    setSearchText("");
    setShowingBookmarks(false);
  };

  const bookmarkedCount = vocabularyData.filter(
    (word) => word.starred,
  ).length;

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="dark" />
      <Header
        title={showingBookmarks ? strings.vocabulary.savedTitle : strings.vocabulary.title}
        showBackButton={showingBookmarks}
        onBack={() => {
          setShowingBookmarks(false);
          if (router.canGoBack()) {
            router.back();
          } else {
            router.replace("/(tabs)");
          }
        }}
        rightActions={
          <>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={strings.vocabulary.profile}
              style={styles.headerActionButton}
              onPress={() => router.push("/profile")}
            >
              <Feather name="user" size={22} color="#333" />
            </TouchableOpacity>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={strings.vocabulary.savedTitle}
              style={styles.headerActionButton}
              onPress={() => setShowingBookmarks((value) => !value)}
            >
              <View style={styles.bookmarkIconContainer}>
                <Feather
                  name="bookmark"
                  size={22}
                  color={showingBookmarks ? "#4B79E4" : "#333"}
                />
                {bookmarkedCount > 0 ? (
                  <View style={styles.bookmarkBadge}>
                    <Text style={styles.bookmarkBadgeText}>
                      {bookmarkedCount}
                    </Text>
                  </View>
                ) : null}
              </View>
            </TouchableOpacity>
          </>
        }
      />
      <VocabularyFilterPanel
        activeFilters={activeFilters}
        activeFiltersText={activeFiltersText}
        searchText={searchText}
        showSearch={showSearch}
        showingBookmarks={showingBookmarks}
        letter={activeFilters.letter}
        onSearchTextChange={setSearchText}
        onToggleSearch={() => setShowSearch((value) => !value)}
        onToggleLetter={toggleLetterFilter}
        onTogglePos={togglePosFilter}
        onClearFilters={clearFilters}
        onStartPractice={() =>
          router.push({
            pathname: "/game",
            params: { letter: activeFilters.letter },
          })
        }
      />
      <VocabularyResults
        words={filteredData}
        isLoading={isLoading}
        loadError={loadError}
        actionError={actionError}
        showingBookmarks={showingBookmarks}
        onToggleBookmark={toggleBookmark}
        onRetry={() => void loadVocabularyData()}
        onClearFilters={clearFilters}
      />
    </SafeAreaView>
  );
}
