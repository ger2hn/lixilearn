import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  SafeAreaView,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useLocalSearchParams } from "expo-router";
import Header from "@/components/ui/Header";
import GameEngine from "@/components/game/GameEngine";
import { gameStyles as styles } from "@/components/game/gameStyles";
import { getAllVocabularyData } from "@/data/vocabulary";
import { theme } from "@/constants/theme";
import { api, type Lesson, type Question } from "@/services/api";

type PlayableQuestion = Question & {
  gameType: "multiple_choice" | "fill_blank";
};

const vocabularyWordsById = new Map(
  getAllVocabularyData().allWords.map((word) => [word.id, word]),
);

const isPlayableQuestion = (
  question: Question,
): question is PlayableQuestion =>
  (question.gameType === "multiple_choice" ||
    question.gameType === "fill_blank") &&
  question.skill === "vocabulary" &&
  (question.gameType !== "multiple_choice" ||
    (Array.isArray(question.options) && question.options.length > 0));

export default function GameScreen() {
  const { letter: letterParam } = useLocalSearchParams<{ letter?: string }>();
  const letter = useMemo(() => {
    const value = typeof letterParam === "string" ? letterParam.toUpperCase() : "";
    return /^[A-Z]$/.test(value) ? value : null;
  }, [letterParam]);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [selectedLesson, setSelectedLesson] = useState<Lesson | null>(null);
  const [questions, setQuestions] = useState<PlayableQuestion[]>([]);
  const [isLoadingLessons, setIsLoadingLessons] = useState(true);
  const [isLoadingQuestions, setIsLoadingQuestions] = useState(false);
  const [lessonsError, setLessonsError] = useState<string | null>(null);
  const [questionsError, setQuestionsError] = useState<string | null>(null);

  const loadLessons = useCallback(async () => {
    setIsLoadingLessons(true);
    setLessonsError(null);
    try {
      setLessons(await api.getLessons({ skill: "vocabulary" }));
    } catch (error) {
      setLessonsError(
        error instanceof Error ? error.message : "Không thể tải bài học.",
      );
    } finally {
      setIsLoadingLessons(false);
    }
  }, []);

  useEffect(() => {
    void loadLessons();
  }, [loadLessons]);

  const loadLessonQuestions = async (lesson: Lesson) => {
    setSelectedLesson(lesson);
    setQuestions([]);
    setQuestionsError(null);
    setIsLoadingQuestions(true);
    try {
      const lessonQuestions = await api.getQuestions(lesson.id);
      const playableQuestions = lessonQuestions
        .filter(isPlayableQuestion)
        .filter((question) => {
          if (!letter) {
            return true;
          }
          const word = question.wordId
            ? vocabularyWordsById.get(question.wordId)
            : undefined;
          return word?.word.toUpperCase().startsWith(letter) ?? false;
        });

      if (playableQuestions.length === 0) {
        setQuestionsError(
          letter
            ? `Chưa có câu hỏi phù hợp với chữ ${letter} trong bài học này. Hãy chọn chủ đề khác.`
            : "Bài học này chưa có câu hỏi trắc nghiệm hoặc điền từ.",
        );
        return;
      }

      setQuestions(playableQuestions);
    } catch (error) {
      setQuestionsError(
        error instanceof Error ? error.message : "Không thể tải câu hỏi.",
      );
    } finally {
      setIsLoadingQuestions(false);
    }
  };

  const returnToLessons = () => {
    setSelectedLesson(null);
    setQuestions([]);
    setQuestionsError(null);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <Header title="Luyện tập" />
      {isLoadingLessons ? (
        <View style={styles.result}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text style={styles.resultText}>Đang tải chủ đề...</Text>
        </View>
      ) : lessonsError ? (
        <View style={styles.result}>
          <Text accessibilityRole="alert" style={styles.error}>
            {lessonsError}
          </Text>
          <TouchableOpacity
            accessibilityRole="button"
            style={styles.secondaryButton}
            onPress={() => void loadLessons()}
          >
            <Text style={styles.secondaryButtonText}>Thử lại</Text>
          </TouchableOpacity>
        </View>
      ) : lessons.length === 0 ? (
        <View style={styles.result}>
          <Text style={styles.resultTitle}>Chưa có chủ đề học</Text>
          <Text style={styles.resultText}>
            Hiện chưa có bài học từ vựng để luyện tập.
          </Text>
        </View>
      ) : isLoadingQuestions ? (
        <View style={styles.result}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text style={styles.resultText}>Đang tải câu hỏi...</Text>
        </View>
      ) : questionsError ? (
        <View style={styles.result}>
          <Text accessibilityRole="alert" style={styles.error}>
            {questionsError}
          </Text>
          {selectedLesson ? (
            <TouchableOpacity
              accessibilityRole="button"
              style={styles.secondaryButton}
              onPress={() => void loadLessonQuestions(selectedLesson)}
            >
              <Text style={styles.secondaryButtonText}>Thử lại</Text>
            </TouchableOpacity>
          ) : null}
          <TouchableOpacity
            accessibilityRole="button"
            style={styles.secondaryButton}
            onPress={returnToLessons}
          >
            <Text style={styles.secondaryButtonText}>Chọn chủ đề khác</Text>
          </TouchableOpacity>
        </View>
      ) : questions.length > 0 ? (
        <GameEngine
          questions={questions}
          onChooseAnotherLesson={returnToLessons}
        />
      ) : (
        <ScrollView contentContainerStyle={styles.content}>
          <Text style={styles.resultText}>
            {letter
              ? `Chọn chủ đề để luyện từ bắt đầu bằng chữ ${letter}.`
              : "Chọn chủ đề bạn muốn luyện tập."}
          </Text>
          {lessons.map((lesson) => (
            <TouchableOpacity
              key={lesson.id}
              accessibilityRole="button"
              style={styles.lessonCard}
              onPress={() => void loadLessonQuestions(lesson)}
            >
              <Text style={styles.lessonTitle}>{lesson.topic}</Text>
              <Text style={styles.resultText}>Cấp độ {lesson.level}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}
