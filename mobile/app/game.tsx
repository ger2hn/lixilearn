import { useCallback, useEffect, useMemo, useRef, useState } from "react";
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
import {
  generateVocabularyQuestions,
  LOCAL_VOCABULARY_LESSON_ID,
} from "@/data/vocabularyQuestions";
import { theme } from "@/constants/theme";
import { strings } from "@/constants/strings";
import {
  api,
  type Lesson,
  type PlayableQuestion,
  type Question,
  type Skill,
} from "@/services/api";

const vocabularyWords = getAllVocabularyData().allWords;
const localVocabularyLesson: Lesson = {
  id: LOCAL_VOCABULARY_LESSON_ID,
  skill: "vocabulary",
  topic: "Oxford",
  level: 1,
  title: "Luyện từ vựng",
};

const isPlayableQuestion = (
  question: Question,
  skill: Skill,
): question is Question & {
  gameType: "multiple_choice" | "fill_blank";
} =>
  (question.gameType === "multiple_choice" ||
    question.gameType === "fill_blank") &&
  question.skill === skill &&
  (question.gameType !== "multiple_choice" ||
    (Array.isArray(question.options) && question.options.length > 0));

export default function GameScreen() {
  const {
    letter: letterParam,
    skill: skillParam,
    lessonId,
  } = useLocalSearchParams<{
    letter?: string;
    skill?: string;
    lessonId?: string;
  }>();
  const letter = useMemo(() => {
    const value = typeof letterParam === "string" ? letterParam.toUpperCase() : "";
    return /^[A-Z]$/.test(value) ? value : null;
  }, [letterParam]);
  const skill: Skill = skillParam === "grammar" ? "grammar" : "vocabulary";
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [selectedLesson, setSelectedLesson] = useState<Lesson | null>(null);
  const [questions, setQuestions] = useState<PlayableQuestion[]>([]);
  const [isLoadingLessons, setIsLoadingLessons] = useState(true);
  const [isLoadingQuestions, setIsLoadingQuestions] = useState(false);
  const [lessonsError, setLessonsError] = useState<string | null>(null);
  const [questionsError, setQuestionsError] = useState<string | null>(null);
  const autoLoadedLessonId = useRef<string | null>(null);

  const loadLessons = useCallback(async () => {
    setIsLoadingLessons(true);
    setLessonsError(null);
    try {
      setLessons(
        skill === "vocabulary"
          ? [localVocabularyLesson]
          : (await api.getLessons({ skill: "grammar" })).filter(
              (lesson) => !lessonId || lesson.id === lessonId,
            ),
      );
    } catch (error) {
      setLessonsError(
        error instanceof Error ? error.message : "Không thể tải bài học.",
      );
    } finally {
      setIsLoadingLessons(false);
    }
  }, [lessonId, skill]);

  useEffect(() => {
    void loadLessons();
  }, [loadLessons]);

  const loadLessonQuestions = useCallback(async (lesson: Lesson) => {
    setSelectedLesson(lesson);
    setQuestions([]);
    setQuestionsError(null);
    setIsLoadingQuestions(true);
    try {
      const playableQuestions =
        skill === "vocabulary"
          ? generateVocabularyQuestions(vocabularyWords, letter ?? undefined)
          : (await api.getQuestions(lesson.id))
              .filter((question) => isPlayableQuestion(question, "grammar"))
              .map((question) => ({
                ...question,
                itemType: "question" as const,
                itemId: question.id,
              }));

      if (playableQuestions.length === 0) {
        setQuestionsError(
          skill === "vocabulary" && letter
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
  }, [letter, skill]);

  const returnToLessons = () => {
    setSelectedLesson(null);
    setQuestions([]);
    setQuestionsError(null);
  };

  useEffect(() => {
    const lesson = lessons[0];
    if (
      lessonId &&
      lessons.length === 1 &&
      lesson.id === lessonId &&
      autoLoadedLessonId.current !== lessonId
    ) {
      autoLoadedLessonId.current = lessonId;
      void loadLessonQuestions(lesson);
    }
  }, [lessonId, lessons, loadLessonQuestions]);

  return (
    <SafeAreaView style={styles.safeArea}>
      <Header title={strings.game.title} />
      {isLoadingLessons ? (
        <View style={styles.result}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text style={styles.resultText}>{strings.game.loadingTopics}</Text>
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
            <Text style={styles.secondaryButtonText}>{strings.game.tryAgain}</Text>
          </TouchableOpacity>
        </View>
      ) : lessons.length === 0 ? (
        <View style={styles.result}>
          <Text style={styles.resultTitle}>{strings.game.noTopics}</Text>
          <Text style={styles.resultText}>
            {skill === "grammar"
              ? strings.game.noGrammar
              : strings.game.noVocabulary}
          </Text>
        </View>
      ) : isLoadingQuestions ? (
        <View style={styles.result}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text style={styles.resultText}>{strings.game.loadingQuestions}</Text>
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
              <Text style={styles.secondaryButtonText}>{strings.game.tryAgain}</Text>
            </TouchableOpacity>
          ) : null}
          <TouchableOpacity
            accessibilityRole="button"
            style={styles.secondaryButton}
            onPress={returnToLessons}
          >
            <Text style={styles.secondaryButtonText}>{strings.game.chooseAnother}</Text>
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
            {skill === "vocabulary" && letter
              ? strings.game.chooseLetter(letter)
              : skill === "grammar"
                ? strings.game.chooseGrammar
                : strings.game.chooseTopic}
          </Text>
          {lessons.map((lesson) => (
            <TouchableOpacity
              key={lesson.id}
              accessibilityRole="button"
              style={styles.lessonCard}
              onPress={() => void loadLessonQuestions(lesson)}
            >
              <Text style={styles.lessonTitle}>
                {lesson.title ?? lesson.topic}
              </Text>
              <Text style={styles.resultText}>{strings.game.lessonLevel(lesson.level)}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}
