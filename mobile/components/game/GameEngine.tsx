import { useRef, useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { api, type PlayableQuestion } from "@/services/api";
import { theme } from "@/constants/theme";
import { gameStyles as styles } from "@/components/game/gameStyles";
import GameResults from "@/components/game/GameResults";

interface GameEngineProps {
  questions: PlayableQuestion[];
  onChooseAnotherLesson: () => void;
}

interface PendingAnswer {
  value: string;
  correct: boolean;
  responseTimeMs: number;
}

export default function GameEngine({
  questions,
  onChooseAnotherLesson,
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
  const startedAt = useRef(Date.now());
  const question = questions[currentIndex];
  const isComplete = currentIndex >= questions.length;

  const submitAnswer = async () => {
    if (!question || isAnswered || isSubmitting) {
      return;
    }

    const currentAnswer = pendingAnswer ?? {
      value: answer.trim(),
      correct:
        answer.trim().toLocaleLowerCase() ===
        question.answer.trim().toLocaleLowerCase(),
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
      if (currentAnswer.correct) {
        setCorrectCount((count) => count + 1);
      }
    } catch (error) {
      setSubmitError(
        error instanceof Error ? error.message : "Không thể lưu kết quả.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const goToNextQuestion = () => {
    setCurrentIndex((index) => index + 1);
    setAnswer("");
    setIsAnswered(false);
    setWasCorrect(false);
    setSubmitError(null);
    setPendingAnswer(null);
    startedAt.current = Date.now();
  };

  const restart = () => {
    setCurrentIndex(0);
    setAnswer("");
    setIsAnswered(false);
    setWasCorrect(false);
    setCorrectCount(0);
    setSubmitError(null);
    setPendingAnswer(null);
    startedAt.current = Date.now();
  };

  if (isComplete) {
    return (
      <GameResults
        correctCount={correctCount}
        total={questions.length}
        onRestart={restart}
        onChooseAnotherLesson={onChooseAnotherLesson}
      />
    );
  }

  if (!question) {
    return null;
  }

  return (
    <ScrollView
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={styles.progress}>
        Câu {currentIndex + 1} / {questions.length}
      </Text>
      <View style={styles.questionCard}>
        <Text style={styles.prompt}>{question.prompt}</Text>
        {question.gameType === "multiple_choice" ? (
          <View style={styles.options}>
            {(question.options ?? []).map((option) => (
              <TouchableOpacity
                key={option}
                accessibilityRole="button"
                accessibilityState={{ selected: answer === option }}
                style={[
                  styles.option,
                  answer === option && styles.optionSelected,
                  isAnswered && option === question.answer && styles.optionCorrect,
                  isAnswered &&
                    answer === option &&
                    !wasCorrect &&
                    styles.optionIncorrect,
                ]}
                disabled={isAnswered || pendingAnswer !== null}
                onPress={() => setAnswer(option)}
              >
                <Text style={styles.optionText}>{option}</Text>
              </TouchableOpacity>
            ))}
          </View>
        ) : (
          <TextInput
            accessibilityLabel="Câu trả lời"
            style={styles.input}
            value={answer}
            onChangeText={setAnswer}
            editable={!isAnswered && pendingAnswer === null}
            placeholder="Nhập câu trả lời"
            autoCapitalize="none"
            returnKeyType="done"
            onSubmitEditing={() => void submitAnswer()}
          />
        )}

        {isAnswered ? (
          <View
            style={[
              styles.feedback,
              !wasCorrect && styles.feedbackIncorrect,
            ]}
          >
            <Text
              style={[
                styles.feedbackTitle,
                !wasCorrect && styles.feedbackTitleIncorrect,
              ]}
            >
              {wasCorrect ? "Chính xác!" : "Chưa chính xác"}
            </Text>
            {!wasCorrect ? (
              <Text style={styles.feedbackText}>
                Đáp án: {question.answer}
              </Text>
            ) : null}
            <Text style={styles.feedbackText}>{question.explanation}</Text>
          </View>
        ) : submitError ? (
          <Text accessibilityRole="alert" style={styles.error}>
            {submitError}
          </Text>
        ) : null}

        {isAnswered ? (
          <TouchableOpacity
            accessibilityRole="button"
            style={styles.submitButton}
            onPress={goToNextQuestion}
          >
            <Text style={styles.submitText}>
              {currentIndex + 1 === questions.length
                ? "Xem kết quả"
                : "Câu tiếp theo"}
            </Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            accessibilityRole="button"
            style={[
              styles.submitButton,
              (!answer.trim() || isSubmitting) && styles.buttonDisabled,
            ]}
            onPress={() => void submitAnswer()}
            disabled={!answer.trim() || isSubmitting}
          >
            {isSubmitting ? (
              <ActivityIndicator color={theme.colors.white} />
            ) : (
              <Text style={styles.submitText}>
                {pendingAnswer ? "Gửi lại kết quả" : "Kiểm tra"}
              </Text>
            )}
          </TouchableOpacity>
        )}
      </View>
    </ScrollView>
  );
}
