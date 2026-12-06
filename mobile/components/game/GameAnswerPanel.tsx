import { ActivityIndicator, Text, TouchableOpacity, View } from "react-native";
import type { PlayableQuestion } from "@/services/api";
import { theme } from "@/constants/theme";
import { gameStyles as styles } from "@/components/game/gameStyles";
import { strings } from "@/constants/strings";
import ArrangeSentenceAnswer from "@/components/game/ArrangeSentenceAnswer";

interface GameAnswerPanelProps {
  question: PlayableQuestion;
  answer: string;
  isAnswered: boolean;
  wasCorrect: boolean;
  isSubmitting: boolean;
  canRetry: boolean;
  submitError: string | null;
  currentIndex: number;
  total: number;
  onChange: (answer: string) => void;
  onSubmit: () => void;
  onNext: () => void;
}

export default function GameAnswerPanel({
  question,
  answer,
  isAnswered,
  wasCorrect,
  isSubmitting,
  canRetry,
  submitError,
  currentIndex,
  total,
  onChange,
  onSubmit,
  onNext,
}: GameAnswerPanelProps) {
  return (
    <>
      <ArrangeSentenceAnswer
        key={question.id}
        question={question}
        answer={answer}
        disabled={isAnswered || canRetry}
        isAnswered={isAnswered}
        wasCorrect={wasCorrect}
        onChange={onChange}
        onSubmit={onSubmit}
      />
      {isAnswered ? (
        <View style={[styles.feedback, !wasCorrect && styles.feedbackIncorrect]}>
          <Text style={[styles.feedbackTitle, !wasCorrect && styles.feedbackTitleIncorrect]}>
            {wasCorrect ? strings.game.correct : strings.game.incorrect}
          </Text>
          {!wasCorrect ? (
            <Text style={styles.feedbackText}>{strings.game.answerLabel}: {question.answer}</Text>
          ) : null}
          <Text style={styles.feedbackText}>
            {question.explanationVi?.trim() || question.explanation}
          </Text>
        </View>
      ) : submitError ? (
        <Text accessibilityRole="alert" style={styles.error}>{submitError}</Text>
      ) : null}
      <TouchableOpacity
        accessibilityRole="button"
        style={[styles.submitButton, !isAnswered && (!answer.trim() || isSubmitting) && styles.buttonDisabled]}
        onPress={isAnswered ? onNext : onSubmit}
        disabled={!isAnswered && (!answer.trim() || isSubmitting)}
      >
        {isSubmitting ? (
          <ActivityIndicator color={theme.colors.white} />
        ) : (
          <Text style={styles.submitText}>
            {isAnswered
              ? currentIndex + 1 === total ? strings.game.seeResults : strings.game.next
              : canRetry ? strings.game.retrySave : strings.game.check}
          </Text>
        )}
      </TouchableOpacity>
    </>
  );
}
