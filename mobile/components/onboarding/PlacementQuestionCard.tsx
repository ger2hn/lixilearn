import { ScrollView, Text, TouchableOpacity, View } from "react-native";
import type { PlacementQuestion } from "@/services/api";
import { strings } from "@/constants/strings";
import { onboardingStyles as styles } from "@/components/onboarding/onboarding.styles";

export default function PlacementQuestionCard({
  question,
  index,
  choice,
  onChoose,
  onNext,
  isLast,
  busy,
  error,
}: {
  question: PlacementQuestion;
  index: number;
  choice?: string;
  onChoose: (choice: string) => void;
  onNext: () => void;
  isLast: boolean;
  busy: boolean;
  error?: string | null;
}) {
  const progress = ((index + 1) / 20) * 100;
  return (
    <View style={styles.quizScreen}>
      <ScrollView style={styles.quizScroll} contentContainerStyle={styles.quizQuestionContent} keyboardShouldPersistTaps="handled">
      {question.passage ? <Text style={styles.card}>{question.passage}</Text> : null}
      <Text style={[styles.title, styles.questionTitle]}>{question.prompt}</Text>
      <View style={styles.questionOptions}>
        {question.options.map((option) => {
          const selected = choice === option;
          return (
            <TouchableOpacity
              key={option}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              style={[styles.option, selected && styles.optionSelected]}
              onPress={() => onChoose(option)}
            >
              <Text style={[styles.optionText, selected && styles.optionTextSelected]}>{option}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
      </ScrollView>
      <View style={styles.quizFooter}>
        <Text style={styles.muted}>{strings.onboarding.questionProgress(index + 1, 20)}</Text>
        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${progress}%` }]} />
        </View>
        {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityState={{ disabled: !choice || busy }}
        disabled={!choice || busy}
        style={[styles.button, styles.quizSubmit, (!choice || busy) && styles.disabledButton]}
        onPress={onNext}
      >
        <Text style={styles.buttonText}>{isLast ? strings.onboarding.submitPlacement : strings.onboarding.nextQuestion}</Text>
      </TouchableOpacity>
      </View>
    </View>
  );
}
