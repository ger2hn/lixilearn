import { useLocalSearchParams } from "expo-router";
import {
  View,
  ScrollView,
  Text,
  StyleSheet,
  SafeAreaView,
  Alert,
} from "react-native";
import Header from "@/components/ui/Header";
import Markdown from "react-native-markdown-display";
import { useEffect, useState } from "react";
import { Ionicons } from "@expo/vector-icons";
import { grammarSearchNames, strings } from "@/constants/strings";
import { getSentence, getSentenceVietnamese, sentences } from "@/data/sentences";
import {
  createGrammarBookmarkId,
  getGrammarBookmarks,
  setGrammarBookmark,
} from "@/services/grammar-bookmarks";

// Store markdown content directly in a JavaScript object instead of trying to import files

export default function SentenceDetailScreen() {
  const { sentence } = useLocalSearchParams<{ sentence: string }>();

  const [markdown, setMarkdown] = useState<string>("");
  const [title, setTitle] = useState<string>(strings.grammar.sentenceTypesCard);
  const [isBookmarked, setIsBookmarked] = useState(false);
  const [isSavingBookmark, setIsSavingBookmark] = useState(false);
  const bookmarkId = createGrammarBookmarkId("sentence", sentence);

  useEffect(() => {
    if (sentence) {
      // If content exists for this sentence
      const englishContent = getSentence(sentence);
      const vietnameseContent = getSentenceVietnamese(sentence);
      setMarkdown(
        [englishContent, vietnameseContent].filter(Boolean).join("\n\n---\n\n") ||
          `# ${strings.common.notFoundTitle}`,
      );
      const englishName = sentences.find((item) => item.link.endsWith(`/${sentence}`))?.title ?? sentence;
      const vietnameseName = grammarSearchNames.sentences[sentence as keyof typeof grammarSearchNames.sentences];
      setTitle(vietnameseName ? `${vietnameseName} (${englishName})` : englishName);
    } else {
      setMarkdown(`# ${strings.common.notFoundTitle}`);
      setTitle(strings.common.notFoundTitle);
    }
  }, [sentence]);

  useEffect(() => {
    let isMounted = true;
    void getGrammarBookmarks()
      .then((ids) => {
        if (isMounted) setIsBookmarked(ids.includes(bookmarkId));
      })
      .catch(() => {
        if (isMounted) {
          Alert.alert(strings.grammarBookmarks.loadError);
        }
      });
    return () => {
      isMounted = false;
    };
  }, [bookmarkId]);

  const toggleBookmark = async (): Promise<void> => {
    if (isSavingBookmark) return;
    setIsSavingBookmark(true);
    try {
      const updatedIds = await setGrammarBookmark(bookmarkId, !isBookmarked);
      setIsBookmarked(updatedIds.includes(bookmarkId));
    } catch (error) {
      console.error("[Grammar] Không cập nhật được bookmark loại câu.", error);
      Alert.alert(strings.grammarBookmarks.saveError);
    } finally {
      setIsSavingBookmark(false);
    }
  };


  return (
    <SafeAreaView style={styles.container}>
      <Header
        title={title}
        showBackButton={true}
        rightIcon={
          <Ionicons
            name={isBookmarked ? "bookmark" : "bookmark-outline"}
            size={22}
            color={isBookmarked ? "#4B79E4" : "#333"}
          />
        }
        onRightPress={() => void toggleBookmark()}
      />

      <ScrollView
        contentContainerStyle={styles.contentContainer}
        showsVerticalScrollIndicator={false}
      >
        {markdown ? (
          <Markdown style={markdownStyles}>{markdown}</Markdown>
        ) : (
          <View style={styles.loadingContainer}>
            <Text style={styles.loadingText}>{strings.common.loading}</Text>
          </View>
        )}

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#EFEFEF",
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#F5F5F7",
    justifyContent: "center",
    alignItems: "center",
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#333",
  },
  bookmarkButton: {
    padding: 8,
  },
  contentContainer: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  loadingText: {
    fontSize: 16,
    color: "#888",
  },
  practiceSection: {
    marginTop: 30,
    padding: 20,
    backgroundColor: "#F8F9FD",
    borderRadius: 16,
  },
  practiceSectionTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#333",
    marginBottom: 16,
  },
  practiceButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#4B79E4",
    paddingVertical: 12,
    borderRadius: 12,
    marginBottom: 12,
  },
  practiceButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "600",
  },
  exerciseButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFFFFF",
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#4B79E4",
  },
  exerciseButtonText: {
    color: "#4B79E4",
    fontSize: 16,
    fontWeight: "600",
  },
  buttonIcon: {
    marginRight: 8,
  },
});

const markdownStyles = StyleSheet.create({
  // Headings
  heading1: {
    fontSize: 24,
    fontWeight: "700",
    color: "#333",
    marginVertical: 16,
  },
  heading2: {
    fontSize: 20,
    fontWeight: "700",
    color: "#444",
    marginTop: 20,
    marginBottom: 10,
  },
  heading3: {
    fontSize: 18,
    fontWeight: "600",
    color: "#555",
    marginTop: 16,
    marginBottom: 8,
  },
  // Paragraphs
  paragraph: {
    fontSize: 16,
    lineHeight: 24,
    color: "#333",
    marginBottom: 16,
  },
  // Lists
  list_item: {
    flexDirection: "row",
    marginBottom: 8,
  },
  bullet_list: {
    marginVertical: 8,
  },
  ordered_list: {
    marginVertical: 8,
  },
  // Bold and italics
  strong: {
    fontWeight: "700",
  },
  em: {
    fontStyle: "italic",
  },
  // Links
  link: {
    color: "#4B79E4",
    textDecorationLine: "underline",
  },
  // Code blocks
  code_inline: {
    fontFamily: "monospace",
    backgroundColor: "#F5F5F7",
    paddingHorizontal: 4,
    paddingVertical: 2,
    borderRadius: 4,
  },
  code_block: {
    backgroundColor: "#F5F5F7",
    padding: 16,
    borderRadius: 8,
    marginVertical: 16,
    fontFamily: "monospace",
  },
  // Horizontal rule
  hr: {
    backgroundColor: "#DDD",
    height: 1,
    marginVertical: 20,
  },
  // Blockquote
  blockquote: {
    borderLeftWidth: 4,
    borderLeftColor: "#4B79E4",
    paddingLeft: 12,
    marginLeft: 8,
    marginVertical: 12,
  },
  // Tables
  table: {
    borderWidth: 1,
    borderColor: "#DDD",
    borderRadius: 8,
    marginVertical: 16,
    overflow: "hidden",
  },
  thead: {
    backgroundColor: "#F5F5F7",
  },
  tr: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderColor: "#DDD",
  },
  th: {
    padding: 12,
    fontWeight: "700",
  },
  td: {
    padding: 12,
  },
});
