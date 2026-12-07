import { useRef, useState } from "react";
import {
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Text,
  View,
} from "react-native";
import { api, type PlayableQuestion } from "@/services/api";
import { gameStyles as styles } from "@/components/game/gameStyles";
import { strings } from "@/constants/strings";
import GameResults from "@/components/game/GameResults";
import QuestionPrompt from "@/components/game/QuestionPrompt";
import GameAnswerPanel from "@/components/game/GameAnswerPanel";
import { isQuestionAnswerCorrect } from "@/utils/question-localization";
import { isArrangedSentenceCorrect } from "@/utils/arrange-sentence";
import type { CompletedGameAnswer } from "@/services/session-playback";

interface GameEngineProps {
  questions: PlayableQuestion[];
  onChooseAnotherLesson: () => void;
  onRestartNewSet?: () => void;
  onPerfectGrammarSet?: (questionIds: string[]) => Promise<boolean>;
  onComplete?: (answers: CompletedGameAnswer[]) => Promise<void> | void;
  bannerMessage?: string | null;
}

interface PendingAnswer { value: string; correct: boolean; responseTimeMs: number }

export default function GameEngine({
  questions,
  onChooseAnotherLesson,
  onRestartNewSet,
  onPerfectGrammarSet,
  onComplete,
  bannerMessage,
}: GameEngineProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answer, setAnswer] = useState("");
  const [isAnswered, setIsAnswered] = useState(false);
  const [wasCorrect, setWasCorrect] = useState(false);
  const [correctCount, setCorrectCount] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [pendingAnswer, setPendingAnswer] = useState<PendingAnswer | null>(
    null,
  );
  const [completedAnswers, setCompletedAnswers] = useState<CompletedGameAnswer[]>([]);
  const startedAt = useRef(Date.now());
  const advancingRef = useRef(false);
  const completionSentRef = useRef(false);
  const question = questions[currentIndex];
  const isComplete = currentIndex >= questions.length;

  const submitAnswer = async () => {
    if (!question || isAnswered || isSubmitting) return;
    const currentAnswer = pendingAnswer ?? {
      value: answer.trim(),
      correct: question.gameType === "arrange_sentence"
        ? isArrangedSentenceCorrect(answer, question.answer)
        : isQuestionAnswerCorrect(answer, question.answer),
      responseTimeMs: Math.max(0, Date.now() - startedAt.current),
    };
    if (!currentAnswer.value) {
      return;
    }
    setPendingAnswer(currentAnswer);
    setIsSubmitting(true);
    setSubmitError(null);
    try {
      await api.submitAttempt({
        skill: question.skill,
        gameType: question.gameType,
        itemType: question.itemType,
        itemId: question.itemId,
        correct: currentAnswer.correct,
        responseTimeMs: currentAnswer.responseTimeMs,
        tzOffsetMinutes: new Date().getTimezoneOffset(),
        ...(question.topic ? { topic: question.topic } : {}),
        ...(question.level !== undefined ? { level: question.level } : {}),
      });
      setWasCorrect(currentAnswer.correct);
      setIsAnswered(true);
      setPendingAnswer(null);
      setCompletedAnswers((previous) => [
        ...previous,
        {
          itemId: question.itemId,
          userAnswer: currentAnswer.value,
          correct: currentAnswer.correct,
        },
      ]);
      if (currentAnswer.correct) {
        setCorrectCount((count) => count + 1);
      }
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : strings.game.saveFailed);
    } finally {
      setIsSubmitting(false);
    }
  };

  const goToNextQuestion = async () => {
    if (advancingRef.current) return;
    advancingRef.current = true;
    const isFinalQuestion = currentIndex + 1 === questions.length;
    const isPerfectGrammarSet =
      isFinalQuestion &&
      wasCorrect &&
      correctCount === questions.length &&
      questions.every((item) => item.skill === "grammar");
    if (isPerfectGrammarSet) {
      await onPerfectGrammarSet?.(questions.map((item) => item.id));
    }
    if (isFinalQuestion && onComplete && !completionSentRef.current) {
      completionSentRef.current = true;
      void Promise.resolve(onComplete(completedAnswers)).catch(() => undefined);
    }
    setCurrentIndex((index) => index + 1);
    setAnswer("");
    setIsAnswered(false);
    setWasCorrect(false);
    setSubmitError(null);
    setPendingAnswer(null);
    startedAt.current = Date.now();
    advancingRef.current = false;
  };

  const restart = () => {
    completionSentRef.current = false;
    setCurrentIndex(0);
    setAnswer("");
    setIsAnswered(false);
    setWasCorrect(false);
    setCorrectCount(0);
    setSubmitError(null);
    setPendingAnswer(null);
    setCompletedAnswers([]);
    startedAt.current = Date.now();
  };

  if (isComplete) {
    return (
      <GameResults
        correctCount={correctCount}
        total={questions.length}
        onRestart={onRestartNewSet ?? restart}
        onChooseAnotherLesson={onChooseAnotherLesson}
      />
    );
  }
  if (!question) {
    return null;
  }

  return (
    <KeyboardAvoidingView style={styles.engine} behavior={Platform.OS === "ios" ? "padding" : undefined}>
    <ScrollView
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={styles.progress}>
        {strings.game.questionProgress(currentIndex + 1, questions.length)}
      </Text>
      {bannerMessage ? (
        <View style={styles.fallbackBanner}>
          <Text style={styles.fallbackBannerText}>{bannerMessage}</Text>
        </View>
      ) : null}
      <View style={styles.questionCard}>
        {question.gameType !== "arrange_sentence" ? (
          <Text style={styles.feedbackText}>
            {question.gameType === "fill_blank"
              ? strings.game.fillMissingWord
              : strings.game.chooseAnswer}
          </Text>
        ) : null}
        <QuestionPrompt question={question} />
        <GameAnswerPanel
          question={question}
          answer={answer}
          isAnswered={isAnswered}
          wasCorrect={wasCorrect}
          isSubmitting={isSubmitting}
          canRetry={pendingAnswer !== null}
          submitError={submitError}
          currentIndex={currentIndex}
          total={questions.length}
          onChange={setAnswer}
          onSubmit={() => void submitAnswer()}
          onNext={() => void goToNextQuestion()}
        />
      </View>
    </ScrollView>
    </KeyboardAvoidingView>
  );
}
