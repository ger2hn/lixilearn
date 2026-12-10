import { ActivityIndicator, ScrollView, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import type { RoadmapDraft } from "@/services/api";
import { strings } from "@/constants/strings";
import { theme } from "@/constants/theme";
import { onboardingStyles as styles } from "@/components/onboarding/onboarding.styles";
import { getRoadmapSaveButton } from "@/services/roadmap-save-view";

export default function RoadmapDraftPreview({
  draft,
  generatedBy,
  isSaving,
  isSaved,
  notice,
  error,
  onSave,
  onOpenApp,
  onLater,
}: {
  draft: RoadmapDraft;
  generatedBy: "ai" | "template";
  isSaving: boolean;
  isSaved: boolean;
  notice?: string | null;
  error?: string | null;
  onSave: () => void;
  onOpenApp: () => void;
  onLater: () => void;
}) {
  const saveButton = getRoadmapSaveButton(isSaving, isSaved);
  return (
    <ScrollView contentContainerStyle={styles.scrollContent}>
      <Text style={styles.title}>{strings.onboarding.roadmapTitle}</Text>
      <Text style={styles.subtitle}>{draft.title}</Text>
      {generatedBy === "template" ? <Text style={styles.answerTitle}>{strings.onboarding.templateTag}</Text> : null}
      {draft.steps.map((step) => (
        <View key={step.id} style={[styles.card, styles.checkRow]}>
          <View style={styles.checkbox}>
            {step.done ? <Ionicons name="checkmark" size={theme.sizes.icon} color={theme.colors.primary} /> : null}
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.answerTitle}>{step.order}. {step.title}</Text>
            {step.description ? <Text style={styles.subtitle}>{step.description}</Text> : null}
          </View>
        </View>
      ))}
      {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
      {notice ? <Text accessibilityLiveRegion="polite" style={styles.muted}>{notice}</Text> : null}
      <TouchableOpacity accessibilityRole="button" disabled={saveButton.disabled} style={[styles.button, saveButton.disabled && styles.savingButton]} onPress={isSaved ? onOpenApp : onSave}>
        {isSaving ? <Text style={styles.buttonText}>{saveButton.label}</Text> : <Text style={styles.buttonText}>{saveButton.label}</Text>}
      </TouchableOpacity>
      <TouchableOpacity accessibilityRole="button" disabled={isSaving} style={styles.secondaryButton} onPress={onLater}>
        <Text style={styles.secondaryText}>{strings.onboarding.saveRoadmapLater}</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}
