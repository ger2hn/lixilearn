import { ScrollView, Text, TouchableOpacity, View } from "react-native";
import type { PlacementSummary } from "@/services/onboarding";
import { strings } from "@/constants/strings";
import { onboardingStyles as styles } from "@/components/onboarding/onboarding.styles";

export default function PlacementResultsView({
  summary,
  isGeneratingRoadmap,
  error,
  onCreateRoadmap,
  onOpenApp,
}: {
  summary: PlacementSummary;
  isGeneratingRoadmap: boolean;
  error?: string | null;
  onCreateRoadmap: () => void;
  onOpenApp: () => void;
}) {
  return (
    <ScrollView contentContainerStyle={styles.scrollContent}>
      <Text style={styles.title}>{strings.onboarding.placementResultTitle}</Text>
      <Text style={styles.subtitle}>{strings.onboarding.levelResult(summary.levelLabel)}</Text>
      <View style={styles.card}>
        {summary.scoreRows.map((row) => (
          <View key={row.level} style={styles.levelRow}>
            <Text style={styles.optionText}>{row.level}</Text>
            <Text style={styles.optionText}>{strings.onboarding.levelScore(row.correct, row.total)}</Text>
            <Text style={[styles.optionText, row.passed ? styles.passed : styles.needsPractice]}>
              {row.passed ? strings.onboarding.passed : strings.onboarding.needsPractice}
            </Text>
          </View>
        ))}
      </View>
      {summary.incorrect.length > 0 ? (
        <>
          <Text style={styles.label}>{strings.onboarding.missedAnswers}</Text>
          {summary.incorrect.map((item, index) => (
            <View key={`${index}-${item.prompt}`} style={styles.card}>
              <Text style={styles.optionText}>{item.prompt}</Text>
              <Text style={styles.answerTitle}>{strings.onboarding.answerCorrect}: {item.correctAnswer}</Text>
              <Text style={styles.subtitle}>{strings.onboarding.explanation}: {item.explanationVi}</Text>
            </View>
          ))}
        </>
      ) : null}
      {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
      {isGeneratingRoadmap ? (
        <Text style={styles.muted}>{strings.onboarding.preparingRoadmap}</Text>
      ) : (
        <>
          <TouchableOpacity accessibilityRole="button" style={styles.button} onPress={onCreateRoadmap}>
            <Text style={styles.buttonText}>{strings.onboarding.createRoadmap}</Text>
          </TouchableOpacity>
          <TouchableOpacity accessibilityRole="button" style={styles.secondaryButton} onPress={onOpenApp}>
            <Text style={styles.secondaryText}>{strings.onboarding.openApp}</Text>
          </TouchableOpacity>
        </>
      )}
    </ScrollView>
  );
}
