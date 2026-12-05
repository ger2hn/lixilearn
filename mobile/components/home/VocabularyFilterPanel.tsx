import {
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import {
  letterOptions,
  posOptions,
  type FilterState,
} from "@/types/vocabulary";
import { getPosColor } from "@/data/vocabulary";
import { theme } from "@/constants/theme";
import { vocabularyStyles as styles } from "@/components/home/vocabularyStyles";
import { strings } from "@/constants/strings";

interface VocabularyFilterPanelProps {
  activeFilters: FilterState;
  activeFiltersText: string;
  searchText: string;
  showSearch: boolean;
  showingBookmarks: boolean;
  letter: string;
  onSearchTextChange: (value: string) => void;
  onToggleSearch: () => void;
  onToggleLetter: (letter: string) => void;
  onTogglePos: (pos: string) => void;
  onClearFilters: () => void;
  onStartPractice: () => void;
}

const FilterButton = ({
  value,
  title,
  isActive,
  onPress,
}: {
  value: string;
  title: string;
  isActive: boolean;
  onPress: () => void;
}) => {
  const posColor = posOptions.includes(value) ? getPosColor(value).main : null;
  return (
    <TouchableOpacity
      style={[
        styles.filterButton,
        isActive
          ? posColor
            ? { backgroundColor: posColor, borderColor: posColor }
            : styles.activeFilter
          : null,
      ]}
      onPress={onPress}
    >
      {isActive ? (
        <Ionicons
          name="checkmark"
          size={16}
          color="white"
          style={styles.checkIcon}
        />
      ) : null}
      <Text style={[styles.filterText, isActive && styles.activeFilterText]}>
        {title}
      </Text>
    </TouchableOpacity>
  );
};

const ScrollableFilterRow = ({ children }: { children: React.ReactNode }) => (
  <ScrollView
    horizontal
    showsHorizontalScrollIndicator={false}
    style={styles.scrollableRow}
  >
    {children}
  </ScrollView>
);

export default function VocabularyFilterPanel({
  activeFilters,
  activeFiltersText,
  searchText,
  showSearch,
  showingBookmarks,
  letter,
  onSearchTextChange,
  onToggleSearch,
  onToggleLetter,
  onTogglePos,
  onClearFilters,
  onStartPractice,
}: VocabularyFilterPanelProps) {
  return (
    <>
      {showSearch ? (
        <View style={styles.searchContainer}>
          <Ionicons
            name="search"
            size={20}
            color="#777"
            style={styles.searchIcon}
          />
          <TextInput
            style={styles.searchInput}
              placeholder={strings.vocabulary.searchPlaceholder}
            value={searchText}
            onChangeText={onSearchTextChange}
            autoFocus
          />
          {searchText ? (
            <TouchableOpacity onPress={() => onSearchTextChange("")}>
              <Ionicons name="close-circle" size={20} color="#777" />
            </TouchableOpacity>
          ) : (
            <TouchableOpacity onPress={onToggleSearch}>
              <Ionicons name="close" size={20} color="#777" />
            </TouchableOpacity>
          )}
        </View>
      ) : (
        <View style={styles.searchPromptContainer}>
          <TouchableOpacity
            style={styles.searchPrompt}
            onPress={onToggleSearch}
          >
            <Ionicons name="search" size={18} color="#777" />
            <Text style={styles.searchPromptText}>{strings.vocabulary.search}</Text>
          </TouchableOpacity>
        </View>
      )}

      {!showingBookmarks ? (
        <View style={styles.filterSection}>
          <ScrollView showsVerticalScrollIndicator={false}>
            <View style={styles.filterRow}>
              <Text style={styles.filterLabel}>{strings.vocabulary.partOfSpeech}</Text>
              <ScrollableFilterRow>
                {posOptions.map((pos) => (
                  <FilterButton
                    key={pos}
                    value={pos}
                    title={strings.vocabulary.partOfSpeechNames[pos] ?? pos}
                    isActive={activeFilters.pos.includes(pos)}
                    onPress={() => onTogglePos(pos)}
                  />
                ))}
              </ScrollableFilterRow>
            </View>

            <View style={styles.filterRow}>
              <Text style={styles.filterLabel}>{strings.vocabulary.letter}</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.letterGrid}
              >
                {letterOptions.map((letter) => (
                  <TouchableOpacity
                    key={letter}
                    style={[
                      styles.letterButton,
                      activeFilters.letter === letter &&
                        styles.activeLetterButton,
                    ]}
                    onPress={() => onToggleLetter(letter)}
                  >
                    <Text
                      style={[
                        styles.letterText,
                        activeFilters.letter === letter &&
                          styles.activeLetterText,
                      ]}
                    >
                      {letter}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>

            <View style={styles.activeFiltersRow}>
              <View style={styles.filterSummary}>
                <Ionicons name="filter" size={16} color="#4B79E4" />
                <Text style={styles.activeFiltersText}>
                  {activeFiltersText}
                </Text>
              </View>
              <TouchableOpacity
                style={styles.clearFiltersButton}
                onPress={onClearFilters}
              >
                <Text style={styles.clearFiltersText}>{strings.vocabulary.clear}</Text>
              </TouchableOpacity>
            </View>
            <TouchableOpacity
              accessibilityRole="button"
              style={styles.practiceButton}
              onPress={onStartPractice}
            >
              <Ionicons name="play" size={18} color={theme.colors.white} />
              <Text style={styles.practiceButtonText}>
                {strings.vocabulary.practiceLetter(letter)}
              </Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      ) : null}
    </>
  );
}
