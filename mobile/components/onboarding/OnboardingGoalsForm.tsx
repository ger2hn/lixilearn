import { KeyboardAvoidingView, Platform, ScrollView, Text, TouchableOpacity, View } from "react-native";
import { strings } from "@/constants/strings";
import type { LearningLevel, LearningPurpose } from "@/services/api";
import { onboardingStyles as styles } from "@/components/onboarding/onboarding.styles";
import StyledTextInput from "@/components/ui/StyledTextInput";
import { theme } from "@/constants/theme";

type GoalValues = { purpose?: LearningPurpose; purposeNote?: string; targetLevel?: Exclude<LearningLevel, "a1">; dailyMinutes?: number };
export type { GoalValues };
const purposes: LearningPurpose[] = ["daily", "workplace", "study_abroad", "exam", "travel", "other"];
const levels: Exclude<LearningLevel, "a1">[] = ["a2", "b1", "b2", "c1"];

export default function OnboardingGoalsForm({
  value,
  onChange,
  onContinue,
  continueLabel,
  error,
}: {
  value: GoalValues;
  onChange: (value: GoalValues) => void;
  onContinue: () => void;
  continueLabel: string;
  error?: string | null;
}) {
  return (
    <KeyboardAvoidingView style={styles.spacer} behavior={Platform.OS === "ios" ? "padding" : undefined}>
    <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
      <Text style={styles.title}>{strings.onboarding.goalsTitle}</Text>
      <Text style={styles.label}>{strings.onboarding.purposeLabel}</Text>
      <View style={styles.optionGrid}>
        {purposes.map((purpose) => {
          const selected = value.purpose === purpose;
          return (
            <TouchableOpacity
              key={purpose}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              style={[styles.option, selected && styles.optionSelected]}
              onPress={() => onChange({ ...value, purpose })}
            >
              <Text style={[styles.optionText, selected && styles.optionTextSelected]}>{strings.onboarding.purposes[purpose]}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
      {value.purpose === "other" ? (
        <StyledTextInput
          frameStyle={styles.noteInputFrame}
          accessibilityLabel={strings.onboarding.purposeNote}
          style={[styles.input, styles.noteInput]}
          placeholder={strings.onboarding.purposeNote}
          placeholderTextColor={theme.colors.placeholder}
          value={value.purposeNote ?? ""}
          onChangeText={(purposeNote) => onChange({ ...value, purposeNote })}
          maxLength={300}
          multiline
        />
      ) : null}
      <Text style={styles.label}>{strings.onboarding.targetLevel}</Text>
      <View style={styles.optionGrid}>
        {levels.map((level) => {
          const selected = value.targetLevel === level;
          return (
            <TouchableOpacity
              key={level}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              style={[styles.option, selected && styles.optionSelected]}
              onPress={() => onChange({ ...value, targetLevel: level })}
            >
              <Text style={[styles.optionText, selected && styles.optionTextSelected]}>{level.toUpperCase()}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
      <Text style={styles.label}>{strings.onboarding.dailyMinutes}</Text>
      <StyledTextInput
        frameStyle={styles.inputFrame}
        accessibilityLabel={strings.onboarding.dailyMinutes}
        style={styles.input}
        placeholder={strings.onboarding.minutesPlaceholder}
        placeholderTextColor={theme.colors.placeholder}
        value={value.dailyMinutes ? String(value.dailyMinutes) : ""}
        onChangeText={(text) => {
          const digits = text.replace(/\D/g, "").slice(0, 3);
          onChange({ ...value, dailyMinutes: digits ? Number(digits) : undefined });
        }}
        keyboardType="number-pad"
        maxLength={3}
      />
      {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
      <TouchableOpacity accessibilityRole="button" style={styles.button} onPress={onContinue}>
        <Text style={styles.buttonText}>{continueLabel}</Text>
      </TouchableOpacity>
    </ScrollView>
    </KeyboardAvoidingView>
  );
}
