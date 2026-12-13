import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router, useLocalSearchParams, type Href } from "expo-router";
import Header from "@/components/ui/Header";
import GameEngine from "@/components/game/GameEngine";
import LessonPickerList from "@/components/game/LessonPickerList";
import { gameStyles as styles } from "@/components/game/gameStyles";
import { theme } from "@/constants/theme";
import { strings } from "@/constants/strings";
import { api, type Lesson, type PlayableQuestion, type QuestionSession, type Skill } from "@/services/api";
import { getGeneratedPracticeSession } from "@/services/generated-practice-session";
import { toPlayableGeneratedQuestions } from "@/services/generated-practice-session";
import {
  buildCreateSessionInput,
  buildUpdateSessionResultInput,
  sessionToPlayableQuestions,
  type CompletedGameAnswer,
} from "@/services/session-playback";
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
    replaySessionId: replaySessionIdParam,
    level: levelParam,
    freshSetNonce: freshSetNonceParam,
  } = useLocalSearchParams<{
    letter?: string;
    skill?: string;
    lessonId?: string;
    source?: string;
    gameType?: string;
    aiSessionId?: string;
    replaySessionId?: string;
    level?: string;
    freshSetNonce?: string;
  }>();
  const aiSessionId = typeof aiSessionIdParam === "string" ? aiSessionIdParam : "";
  const replaySessionId = typeof replaySessionIdParam === "string" ? replaySessionIdParam : "";
  const levelValue = Number(levelParam ?? 1);
  const level = Number.isInteger(levelValue) && levelValue >= 1 && levelValue <= 4
    ? levelValue as 1 | 2 | 3 | 4
    : 1;
  const freshSetNonce = typeof freshSetNonceParam === "string" ? freshSetNonceParam : "";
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
  const [gameRunKey, setGameRunKey] = useState(0);
  const [replaySession, setReplaySession] = useState<QuestionSession | null>(null);
  const [isLoadingLessons, setIsLoadingLessons] = useState(true);
  const [isLoadingQuestions, setIsLoadingQuestions] = useState(false);
  const [lessonsError, setLessonsError] = useState<string | null>(null);
  const [questionsError, setQuestionsError] = useState<string | null>(null);
  const autoLoadedLessonId = useRef<string | null>(null);
  const autoLoadedVocabularySource = useRef<string | null>(null);

  const loadLessons = useCallback(async (): Promise<void> => {
    if (replaySessionId) {
      setIsLoadingLessons(true);
      setLessonsError(null);
      try {
        const session = await api.getSession(replaySessionId);
        setReplaySession(session);
        setQuestions(sessionToPlayableQuestions(session));
      } catch (error) {
        setLessonsError(
          error instanceof Error ? error.message : strings.sessions.loadDetailFailed,
        );
      } finally {
        setIsLoadingLessons(false);
      }
      return;
    }
    if (aiSessionId) {
      setIsLoadingLessons(true);
      try {
        const generated = aiSession ? aiSession : await api.getPracticeSet(aiSessionId).then((result) => ({ generatedBy: result.generatedBy, questions: toPlayableGeneratedQuestions(result) }));
        if (generated.questions.length === 0) setQuestionsError(strings.game.noPlayableQuestions);
        else setQuestions(generated.questions);
      } catch (error) {
        setQuestionsError(error instanceof Error ? error.message : strings.game.noPlayableQuestions);
      } finally { setIsLoadingLessons(false); }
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
  }, [aiSession, aiSessionId, replaySessionId, skill, source]);

  useEffect(() => {
    void loadLessons();
  }, [loadLessons]);

  const loadLessonQuestions = useCallback(async (lesson: Lesson): Promise<void> => {
    const currentLesson = { ...lesson, level };
    setSelectedLesson(currentLesson);
    setQuestions([]);
    setQuestionsError(null);
    setIsLoadingQuestions(true);
    try {
      if (skill === "grammar" && level > 1) {
        const response = await api.generatePractice({
          source: "topic",
          lessonId: lesson.id,
          level,
          count: 10,
          gameTypes: ["multiple_choice", "fill_blank", "arrange_sentence"],
        });
        const generated = response.generatedBy === "ai"
          ? toPlayableGeneratedQuestions(response)
          : [];
        if (generated.length === 0) {
          setQuestionsError(strings.game.levelUpdating);
          return;
        }
        setQuestions(generated.map((question) => ({ ...question, level })));
        setGameRunKey((previous) => previous + 1);
        return;
      }
      const result = await getPracticeQuestions(
        currentLesson,
        skill,
        source,
        gameType,
        letter,
        level,
      );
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
      setGameRunKey((previous) => previous + 1);
    } catch (error) {
      setQuestionsError(
        skill === "grammar" && level > 1
          ? strings.game.levelUpdating
          : error instanceof Error ? error.message : strings.game.questionsLoadFailed,
      );
    } finally {
      setIsLoadingQuestions(false);
    }
  }, [gameType, letter, level, skill, source]);

  const returnToLessons = (): void => {
    router.push("/practice/topics" as Href);
  };

  useEffect(() => {
    const lesson = lessons.find((item) => item.id === lessonId);
    const autoLoadKey = `${lessonId ?? ""}:${level}:${freshSetNonce}`;
    if (lessonId && lesson && autoLoadedLessonId.current !== autoLoadKey) {
      autoLoadedLessonId.current = autoLoadKey;
      void loadLessonQuestions(lesson);
    }
  }, [freshSetNonce, lessonId, lessons, level, loadLessonQuestions]);

  useEffect(() => {
    if (
      skill === "vocabulary" &&
      ["due", "saved_vocabulary", "random", "level_path"].includes(source) &&
      autoLoadedVocabularySource.current !== `${source}:${level}:${freshSetNonce}` &&
      lessons.length === 1
    ) {
      autoLoadedVocabularySource.current = `${source}:${level}:${freshSetNonce}`;
      void loadLessonQuestions(lessons[0]);
    }
  }, [freshSetNonce, lessons, level, loadLessonQuestions, skill, source]);

  const handlePerfectGrammarSet = async (questionIds: string[]): Promise<boolean> => {
    try {
      await markGrammarQuestionsCompleted(questionIds);
      return true;
    } catch (error) {
      console.error(strings.review.practiceProgressSaveFailed, error);
      return false;
    }
  };

  const startFreshSet = (): void => {
    const currentSkill = replaySession?.source === "vocab"
      ? "vocabulary"
      : replaySession ? "grammar" : questions[0]?.skill ?? skill;
    const currentLessonId = replaySession?.lessonId ?? selectedLesson?.id ?? lessonId;
    const currentLevel = Number(replaySession?.level ?? selectedLesson?.level ?? questions[0]?.level ?? level);
    const currentLetter = replaySession?.topic && /^[A-Z]$/.test(replaySession.topic)
      ? replaySession.topic
      : letter;
    setReplaySession(null);
    router.replace({
      pathname: "/game",
      params: {
        skill: currentSkill,
        source: "level_path",
        ...(currentLessonId ? { lessonId: currentLessonId } : {}),
        level: String(currentLevel),
        gameType: replaySession?.gameTypes[0] ?? gameType ?? "multiple_choice",
        ...(currentLetter ? { letter: currentLetter } : {}),
        freshSetNonce: String(Date.now()),
      },
    });
  };

  const handleSessionComplete = useCallback(async (
    answers: CompletedGameAnswer[],
  ): Promise<void> => {
    if (replaySession) {
      const input = buildUpdateSessionResultInput(questions, answers);
      try {
        await api.updateSessionResult(replaySession.id, input);
      } catch {
        try {
          await api.updateSessionResult(replaySession.id, input);
        } catch {
          // Lưu session không được chặn trang kết quả.
        }
      }
      return;
    }
    const sessionSource = aiSessionId ? "ai" : skill === "vocabulary" ? "vocab" : "grammar";
    const sessionInput = buildCreateSessionInput(
      {
        source: sessionSource,
        mode: aiSessionId ? "ai" : "practice",
        gameTypes: [...new Set(questions.map((question) => question.gameType))],
        topic: skill === "vocabulary"
          ? letter ?? "Oxford"
          : selectedLesson?.topic ?? questions[0]?.topic,
        lessonId: selectedLesson?.id ?? questions[0]?.lessonId,
        level: questions[0]?.level ?? selectedLesson?.level ?? level,
        title: aiSessionId
          ? strings.sessions.sourceAi
          : skill === "vocabulary"
            ? letter
              ? strings.game.vocabularyLetterTitle(letter)
              : strings.sessions.sourceVocabulary
            : selectedLesson?.title ?? strings.sessions.sourceGrammar,
      },
      questions,
      answers,
      `s_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`,
    );
    try {
      await api.createSession(sessionInput);
    } catch {
      try {
        await api.createSession(sessionInput);
      } catch {
        // Lưu session không được chặn trang kết quả.
      }
    }
  }, [aiSessionId, letter, level, questions, replaySession, selectedLesson, skill]);

  return (
    <SafeAreaView style={styles.safeArea}>
      <Header title={strings.game.title} />
      {isLoadingLessons ? (
        <View style={styles.result}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text style={styles.resultText}>{strings.common.loading}</Text>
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
          <Text style={styles.resultText}>{strings.common.loading}</Text>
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
          key={gameRunKey}
          questions={questions}
          onChooseAnotherLesson={returnToLessons}
          onComplete={handleSessionComplete}
          onRestartNewSet={startFreshSet}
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
