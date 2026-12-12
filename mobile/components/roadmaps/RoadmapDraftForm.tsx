import { useState } from "react";
import { ActivityIndicator, ScrollView, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import type { LearningLevel, LearningPurpose, RoadmapDraft, RoadmapDraftResponse, VocabularyTopicRef } from "@/services/api";
import { api } from "@/services/api";
import { strings } from "@/constants/strings";
import { commonStyles } from "@/components/ui/commonStyles";
import { theme } from "@/constants/theme";
import { buildLocalRoadmapTemplate } from "@/services/roadmap-interactions";
import { roadmapStyles as styles } from "@/components/roadmaps/roadmapStyles";

const purposes: LearningPurpose[] = ["daily", "workplace", "study_abroad", "exam", "travel", "other"];
const levels: LearningLevel[] = ["a1", "a2", "b1", "b2", "c1"];

export default function RoadmapDraftForm({
  initialPurpose,
  initialCurrentLevel,
  initialTargetLevel,
  vocabTopics,
  onCancel,
  onSave,
}: {
  initialPurpose: LearningPurpose;
  initialCurrentLevel: LearningLevel;
  initialTargetLevel: Exclude<LearningLevel, "a1">;
  vocabTopics: VocabularyTopicRef[];
  onCancel: () => void;
  onSave: (draft: RoadmapDraft) => Promise<void>;
}) {
  const [purpose, setPurpose] = useState(initialPurpose);
  const [currentLevel, setCurrentLevel] = useState(initialCurrentLevel);
  const [targetLevel, setTargetLevel] = useState<Exclude<LearningLevel, "a1">>(initialTargetLevel);
  const [draftResponse, setDraftResponse] = useState<RoadmapDraftResponse | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const generate = async (template: boolean) => {
    setIsGenerating(true); setError(null);
    const input = { source: "manual" as const, currentLevel, targetLevel, purpose, vocabTopics };
    try {
      if (template) {
        const lessons = await api.getLessons({ skill: "grammar" });
        setDraftResponse({ draft: buildLocalRoadmapTemplate(input, vocabTopics, lessons), generatedBy: "template" });
      } else {
        setDraftResponse(await api.generateRoadmap(input));
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : strings.roadmaps.generateFailed);
    } finally { setIsGenerating(false); }
  };

  const save = async () => {
    if (!draftResponse || isSaving) return;
    setIsSaving(true); setError(null);
    try { await onSave(draftResponse.draft); }
    catch (reason) { setError(reason instanceof Error ? reason.message : strings.roadmaps.saveFailed); }
    finally { setIsSaving(false); }
  };

  const renderOptions = <T extends string>(items: readonly T[], selected: T, onSelect: (value: T) => void, label: (value: T) => string) => (
    <View style={styles.optionRow}>
      {items.map((item) => {
        const chosen = item === selected;
        return (
          <TouchableOpacity key={item} accessibilityRole="button" accessibilityState={{ selected: chosen }} style={[styles.option, chosen && styles.optionSelected]} onPress={() => onSelect(item)}>
            <Text style={[styles.optionText, chosen && styles.optionTextSelected]}>{label(item)}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );

  return (
    <ScrollView contentContainerStyle={[styles.content, commonStyles.formContent]} keyboardShouldPersistTaps="handled">
      <Text style={styles.title}>{draftResponse ? strings.roadmaps.draftTitle : strings.roadmaps.create}</Text>
      {draftResponse ? (
        <>
          <Text style={styles.cardTitle}>{draftResponse.draft.title}</Text>
          <Text style={styles.templateTag}>{draftResponse.generatedBy === "template" ? strings.roadmaps.templateTag : strings.roadmaps.aiTag}</Text>
          {draftResponse.draft.steps.map((step) => (
            <View key={step.id} style={[styles.card, styles.stepRow]}>
              <View style={styles.checkbox}>{step.done ? <Ionicons name="checkmark" size={theme.sizes.icon} color={theme.colors.success} /> : null}</View>
              <View style={styles.stepButton}>
                <Text style={styles.stepTitle}>{step.order}. {step.title}</Text>
                {step.description ? <Text style={styles.stepDescription}>{step.description}</Text> : null}
              </View>
            </View>
          ))}
          {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
          <TouchableOpacity accessibilityRole="button" disabled={isSaving} style={[styles.button, isSaving && styles.disabled]} onPress={() => void save()}>
            {isSaving ? <ActivityIndicator color={theme.colors.white} /> : <Text style={styles.buttonText}>{strings.roadmaps.save}</Text>}
          </TouchableOpacity>
          <TouchableOpacity accessibilityRole="button" disabled={isSaving} style={styles.secondaryButton} onPress={() => setDraftResponse(null)}>
            <Text style={styles.secondaryText}>{strings.roadmaps.saveLater}</Text>
          </TouchableOpacity>
        </>
      ) : (
        <>
          <Text style={styles.label}>{strings.onboarding.purposeLabel}</Text>
          {renderOptions(purposes, purpose, setPurpose, (value) => strings.onboarding.purposes[value])}
          <Text style={styles.label}>{strings.roadmaps.currentLevel}</Text>
          {renderOptions(levels, currentLevel, setCurrentLevel, (value) => value.toUpperCase())}
          <Text style={styles.label}>{strings.roadmaps.targetLevel}</Text>
          {renderOptions(levels.filter((value) => value !== "a1") as Exclude<LearningLevel, "a1">[], targetLevel, setTargetLevel, (value) => value.toUpperCase())}
          {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
          {isGenerating ? <ActivityIndicator style={styles.loading} color={theme.colors.primary} /> : (
            <>
              <TouchableOpacity accessibilityRole="button" style={styles.button} onPress={() => void generate(false)}>
                <Text style={styles.buttonText}>{strings.roadmaps.createWithAi}</Text>
              </TouchableOpacity>
              <TouchableOpacity accessibilityRole="button" style={styles.secondaryButton} onPress={() => void generate(true)}>
                <Text style={styles.secondaryText}>{strings.roadmaps.createTemplate}</Text>
              </TouchableOpacity>
              <TouchableOpacity accessibilityRole="button" style={styles.secondaryButton} onPress={onCancel}>
                <Text style={styles.secondaryText}>{strings.common.cancel}</Text>
              </TouchableOpacity>
            </>
          )}
        </>
      )}
    </ScrollView>
  );
}
