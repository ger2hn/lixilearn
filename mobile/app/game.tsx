import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  SafeAreaView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import Header from "@/components/ui/Header";
import GameEngine from "@/components/game/GameEngine";
import LessonPickerList from "@/components/game/LessonPickerList";
import { gameStyles as styles } from "@/components/game/gameStyles";
import { theme } from "@/constants/theme";
import { strings } from "@/constants/strings";
import type { Lesson, PlayableQuestion, Skill } from "@/services/api";
import { getGeneratedPracticeSession } from "@/services/generated-practice-session";
import { markGrammarQuestionsCompleted } from "@/services/grammar-practice-progress";
import {
  getPracticeLessons,
  getPracticeQuestions,
} from "@/services/practice-content";

export default function GameScreen() {
  const {
    letter: letterParam,
    skill: skillParam,
    lessonId,
    source: sourceParam,
    gameType: gameTypeParam,
    aiSessionId: aiSessionIdParam,
  } = useLocalSearchParams<{
    letter?: string;
    skill?: string;
    lessonId?: string;
    source?: string;
    gameType?: string;
    aiSessionId?: string;
  }>();
  const aiSessionId = typeof aiSessionIdParam === "string" ? aiSessionIdParam : "";
  const aiSession = useMemo(
    () => (aiSessionId ? getGeneratedPracticeSession(aiSessionId) : undefined),
    [aiSessionId],
  );
  const letter = useMemo(() => {
    const value = typeof letterParam === "string" ? letterParam.toUpperCase() : "";
    return /^[A-Z]$/.test(value) ? value : null;
  }, [letterParam]);
  const source = typeof sourceParam === "string" ? sourceParam : "";
  const gameType = gameTypeParam === "fill_blank"
    ? "fill_blank"
    : gameTypeParam === "arrange_sentence"
      ? "arrange_sentence"
      : gameTypeParam === "multiple_choice"
        ? "multiple_choice"
        : null;
  const skill: Skill =
    source === "saved_grammar" || source === "grammar_lesson" || skillParam === "grammar"
      ? "grammar"
      : "vocabulary";
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [selectedLesson, setSelectedLesson] = useState<Lesson | null>(null);
  const [questions, setQuestions] = useState<PlayableQuestion[]>([]);
  const [isLoadingLessons, setIsLoadingLessons] = useState(true);
  const [isLoadingQuestions, setIsLoadingQuestions] = useState(false);
  const [lessonsError, setLessonsError] = useState<string | null>(null);
  const [questionsError, setQuestionsError] = useState<string | null>(null);
  const autoLoadedLessonId = useRef<string | null>(null);
  const autoLoadedVocabularySource = useRef<string | null>(null);

  const loadLessons = useCallback(async (): Promise<void> => {
    if (aiSessionId) {
      setIsLoadingLessons(false);
      if (!aiSession || aiSession.questions.length === 0) {
        setQuestionsError(strings.game.noPlayableQuestions);
        return;
      }
      setQuestions(aiSession.questions);
      return;
    }
    setIsLoadingLessons(true);
    setLessonsError(null);
    try {
      setLessons(await getPracticeLessons(skill, source));
    } catch (error) {
      setLessonsError(
        error instanceof Error ? error.message : strings.game.lessonLoadFailed,
      );
    } finally {
      setIsLoadingLessons(false);
    }
  }, [aiSession, aiSessionId, skill, source]);

  useEffect(() => {
    void loadLessons();
  }, [loadLessons]);

  const loadLessonQuestions = useCallback(async (lesson: Lesson): Promise<void> => {
    setSelectedLesson(lesson);
    setQuestions([]);
    setQuestionsError(null);
    setIsLoadingQuestions(true);
    try {
      const result = await getPracticeQuestions(lesson, skill, source, gameType, letter);
      if (result.questions.length === 0) {
        setQuestionsError(
          result.allGrammarQuestionsCompleted
            ? strings.game.grammarLessonCompleted
            : skill === "vocabulary" && letter
              ? strings.game.noQuestionsForLetter(letter)
              : strings.game.noPlayableQuestions,
        );
        return;
      }
      setQuestions(result.questions);
    } catch (error) {
      setQuestionsError(
        error instanceof Error ? error.message : strings.game.questionsLoadFailed,
      );
    } finally {
      setIsLoadingQuestions(false);
    }
  }, [gameType, letter, skill, source]);

  const returnToLessons = (): void => {
    if (aiSessionId) {
      router.back();
      return;
    }
    setSelectedLesson(null);
    setQuestions([]);
    setQuestionsError(null);
  };

  useEffect(() => {
    const lesson = lessons.find((item) => item.id === lessonId);
    if (lessonId && lesson && autoLoadedLessonId.current !== lessonId) {
      autoLoadedLessonId.current = lessonId;
      void loadLessonQuestions(lesson);
    }
  }, [lessonId, lessons, loadLessonQuestions]);

  useEffect(() => {
    if (
      skill === "vocabulary" &&
      ["due", "saved_vocabulary", "random"].includes(source) &&
      autoLoadedVocabularySource.current !== source &&
      lessons.length === 1
    ) {
      autoLoadedVocabularySource.current = source;
      void loadLessonQuestions(lessons[0]);
    }
  }, [lessons, loadLessonQuestions, skill, source]);

  const handlePerfectGrammarSet = async (questionIds: string[]): Promise<boolean> => {
    try {
      await markGrammarQuestionsCompleted(questionIds);
      return true;
    } catch (error) {
      console.error(strings.review.practiceProgressSaveFailed, error);
      return false;
    }
  };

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
          <Text accessibilityRole="alert" style={styles.error}>{lessonsError}</Text>
          <TouchableOpacity
            accessibilityRole="button"
            style={styles.secondaryButton}
            onPress={() => void loadLessons()}
          >
            <Text style={styles.secondaryButtonText}>{strings.game.tryAgain}</Text>
          </TouchableOpacity>
        </View>
      ) : isLoadingQuestions ? (
        <View style={styles.result}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text style={styles.resultText}>{strings.game.loadingQuestions}</Text>
        </View>
      ) : questionsError ? (
        <View style={styles.result}>
          <Text accessibilityRole="alert" style={styles.error}>{questionsError}</Text>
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
          onPerfectGrammarSet={
            aiSession?.generatedBy === "ai" ? undefined : handlePerfectGrammarSet
          }
          bannerMessage={
            aiSession?.generatedBy === "fallback"
              ? strings.game.aiFallbackNotice
              : null
          }
        />
      ) : lessons.length === 0 ? (
        <View style={styles.result}>
          <Text style={styles.resultTitle}>{strings.game.noTopics}</Text>
          <Text style={styles.resultText}>
            {source === "saved_grammar"
              ? strings.game.noSavedGrammar
              : skill === "grammar"
                ? strings.game.noGrammar
                : strings.game.noVocabulary}
          </Text>
        </View>
      ) : (
        <LessonPickerList
          lessons={lessons}
          skill={skill}
          letter={letter}
          onSelectLesson={(lesson) => void loadLessonQuestions(lesson)}
        />
      )}
    </SafeAreaView>
  );
}
