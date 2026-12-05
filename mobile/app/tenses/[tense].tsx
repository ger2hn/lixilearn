import { router, useLocalSearchParams } from "expo-router";
import {
  View,
  ScrollView,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  Alert,
} from "react-native";
import Header from "@/components/ui/Header";
import Markdown from "react-native-markdown-display";
import { useEffect, useState } from "react";
import { Ionicons } from "@expo/vector-icons";
import { strings } from "@/constants/strings";
import { grammarSearchNames } from "@/constants/strings";
import { getTense, getTenseVietnamese, tenses } from "@/data/tenses";
import { api, isMockMode } from "@/services/api";
import {
  createGrammarBookmarkId,
  getGrammarBookmarks,
  setGrammarBookmark,
} from "@/services/grammar-bookmarks";

export default function TenseDetailScreen() {
  const { tense } = useLocalSearchParams<{ tense: string }>();
  const [markdown, setMarkdown] = useState<string>("");
  const [title, setTitle] = useState<string>(strings.tenses.listTitle);
  const [lessonId, setLessonId] = useState<string | null>(null);
  const [isBookmarked, setIsBookmarked] = useState(false);
  const [isSavingBookmark, setIsSavingBookmark] = useState(false);
  const bookmarkId = createGrammarBookmarkId("tense", tense);

  useEffect(() => {
    if (tense) {
      // If content exists for this tense
      const englishContent = getTense(tense);
      const vietnameseContent = getTenseVietnamese(tense);
      setMarkdown(
        englishContent
          ? vietnameseContent
            ? `${englishContent}\n\n---\n\n${vietnameseContent}`
            : englishContent
          : `# ${strings.common.notFoundTitle}`,
      );
      const englishName = tenses.find((item) => item.link.endsWith(`/${tense}`))?.title ?? tense;
      const vietnameseName = grammarSearchNames.tenses[tense as keyof typeof grammarSearchNames.tenses];
      setTitle(vietnameseName ? `${vietnameseName} (${englishName})` : englishName);
    } else {
      setMarkdown(`# ${strings.common.notFoundTitle}`);
      setTitle(strings.common.notFoundTitle);
    }
  }, [tense]);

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

  useEffect(() => {
    let isMounted = true;
    setLessonId(null);

    const findPlayableLesson = async (): Promise<void> => {
      try {
        const lessons = await api.getLessons({ skill: "grammar" });
        const lesson = lessons.find(
          (item) =>
            item.id === tense ||
            (isMockMode &&
              tense === "present_simple" &&
              item.id === "mock-grammar-present-simple"),
        );
        if (!lesson) return;
        const questions = await api.getQuestions(lesson.id);
        const hasPlayableQuestion = questions.some(
          (question) =>
            question.skill === "grammar" &&
            (question.gameType === "multiple_choice" ||
              question.gameType === "fill_blank"),
        );
        if (isMounted && hasPlayableQuestion) {
          setLessonId(lesson.id);
        }
      } catch {
        // Ẩn nút luyện tập khi không xác nhận được nội dung khả dụng.
      }
    };

    void findPlayableLesson();
    return () => {
      isMounted = false;
    };
  }, [tense]);

  const openLessonGame = (): void => {
    if (lessonId) {
      router.push({ pathname: "/game", params: { skill: "grammar", lessonId } });
    }
  };

  const toggleBookmark = async (): Promise<void> => {
    if (isSavingBookmark) return;
    setIsSavingBookmark(true);
    try {
      const updatedIds = await setGrammarBookmark(bookmarkId, !isBookmarked);
      setIsBookmarked(updatedIds.includes(bookmarkId));
    } catch (error) {
      console.error("[Grammar] Không cập nhật được bookmark thì.", error);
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

        {lessonId ? (
          <View style={styles.practiceSection}>
            <Text style={styles.practiceSectionTitle}>{strings.tenses.detailPractice}</Text>
            <TouchableOpacity
              style={styles.practiceButton}
              onPress={openLessonGame}
            >
              <Ionicons
                name="play-circle"
                size={22}
                color="#FFFFFF"
                style={styles.buttonIcon}
              />
              <Text style={styles.practiceButtonText}>{strings.tenses.quiz}</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.exerciseButton}
              onPress={openLessonGame}
            >
              <Ionicons
                name="document-text"
                size={22}
                color="#4B79E4"
                style={styles.buttonIcon}
              />
              <Text style={styles.exerciseButtonText}>{strings.tenses.exercises}</Text>
            </TouchableOpacity>
          </View>
        ) : null}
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
