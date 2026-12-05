import {
  ActivityIndicator,
  FlatList,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { WordItem } from "@/components/home/WordItem";
import { vocabularyStyles as styles } from "@/components/home/vocabularyStyles";
import type { VocabularyWord } from "@/types/vocabulary";
import { strings } from "@/constants/strings";

interface VocabularyResultsProps {
  words: VocabularyWord[];
  isLoading: boolean;
  loadError: string | null;
  actionError: string | null;
  showingBookmarks: boolean;
  onToggleBookmark: (wordId: string) => void;
  onRetry: () => void;
  onClearFilters: () => void;
}

export default function VocabularyResults({
  words,
  isLoading,
  loadError,
  actionError,
  showingBookmarks,
  onToggleBookmark,
  onRetry,
  onClearFilters,
}: VocabularyResultsProps) {
  return (
    <>
      {actionError ? (
        <Text accessibilityRole="alert" style={styles.actionError}>
          {actionError}
        </Text>
      ) : null}
      {isLoading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#4B79E4" />
          <Text style={styles.loadingText}>{strings.vocabulary.loading}</Text>
        </View>
      ) : loadError ? (
        <View style={styles.loadErrorContainer}>
          <Text accessibilityRole="alert" style={styles.loadErrorText}>
            {loadError}
          </Text>
          <TouchableOpacity
            accessibilityRole="button"
            style={styles.retryButton}
            onPress={onRetry}
          >
            <Text style={styles.retryButtonText}>{strings.vocabulary.retry}</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={words}
          renderItem={({ item }) => (
            <WordItem item={item} onToggleStar={onToggleBookmark} />
          )}
          keyExtractor={(item) => item.id}
          style={styles.wordList}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              {showingBookmarks ? (
                <>
                  <Ionicons name="bookmark-outline" size={48} color="#CCC" />
                  <Text style={styles.emptyText}>
                    {strings.vocabulary.noSavedWords}
                  </Text>
                </>
              ) : (
                <>
                  <Ionicons name="search-outline" size={48} color="#CCC" />
                  <Text style={styles.emptyText}>
                    {strings.vocabulary.noFilteredWords}
                  </Text>
                </>
              )}
              <TouchableOpacity
                style={styles.resetButton}
                onPress={onClearFilters}
              >
                <Text style={styles.resetButtonText}>{strings.vocabulary.resetFilters}</Text>
              </TouchableOpacity>
            </View>
          }
        />
      )}
    </>
  );
}
