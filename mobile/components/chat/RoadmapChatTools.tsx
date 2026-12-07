import { useEffect, useState } from "react";
import { KeyboardAvoidingView, Modal, Platform, ScrollView, Text, TouchableOpacity, View } from "react-native";
import type { ChatRoadmapInput, LearningLevel, LearningPurpose, UserProfile, VocabularyTopicRef } from "@/services/api";
import { strings } from "@/constants/strings";
import { chatStyles as styles } from "@/components/chat/chatStyles";

const levels: LearningLevel[] = ["a1", "a2", "b1", "b2", "c1"];
const targetLevels: Exclude<LearningLevel, "a1">[] = ["a2", "b1", "b2", "c1"];
const purposes: LearningPurpose[] = ["daily", "workplace", "study_abroad", "exam", "travel", "other"];

export default function RoadmapChatTools({
  profile,
  vocabTopics,
  isBusy,
  onGenerate,
}: {
  profile: UserProfile | null;
  vocabTopics: VocabularyTopicRef[];
  isBusy: boolean;
  onGenerate: (input: ChatRoadmapInput) => void;
}) {
  const [visible, setVisible] = useState(false);
  const [purpose, setPurpose] = useState<LearningPurpose>("daily");
  const [currentLevel, setCurrentLevel] = useState<LearningLevel>("a1");
  const [targetLevel, setTargetLevel] = useState<Exclude<LearningLevel, "a1">>("a2");

  useEffect(() => {
    const goal = profile?.onboarding;
    if (!goal) return;
    setPurpose(goal.purpose);
    setCurrentLevel(goal.currentLevel ?? "a1");
    setTargetLevel(goal.targetLevel);
  }, [profile]);

  const select = <T extends string>(
    choices: readonly T[],
    selected: T,
    onSelect: (value: T) => void,
    label: (value: T) => string,
  ) => (
    <View style={styles.roadmapOptionRow}>
      {choices.map((choice) => {
        const chosen = choice === selected;
        return (
          <TouchableOpacity key={choice} accessibilityRole="button" accessibilityState={{ selected: chosen }} style={[styles.roadmapOption, chosen && styles.roadmapOptionSelected]} onPress={() => onSelect(choice)}>
            <Text style={[styles.roadmapOptionText, chosen && styles.roadmapOptionTextSelected]}>{label(choice)}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );

  const generate = (input: ChatRoadmapInput) => {
    setVisible(false);
    onGenerate(input);
  };

  const handleQuickAction = () => {
    const goal = profile?.onboarding;
    if (goal?.purpose && goal.targetLevel) {
      generate({
        purpose: goal.purpose,
        currentLevel: goal.currentLevel ?? "a1",
        targetLevel: goal.targetLevel,
        vocabTopics,
      });
      return;
    }
    setVisible(true);
  };

  return (
    <>
      <TouchableOpacity accessibilityRole="button" style={styles.roadmapQuickAction} onPress={handleQuickAction} disabled={isBusy}>
        <Text style={styles.roadmapQuickText}>{strings.chat.createRoadmapPrompt}</Text>
      </TouchableOpacity>
      <Modal visible={visible} transparent animationType="fade" onRequestClose={() => setVisible(false)}>
        <KeyboardAvoidingView style={styles.roadmapFormShade} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView contentContainerStyle={styles.roadmapFormScroll} keyboardShouldPersistTaps="handled">
          <View style={styles.roadmapFormCard}>
            <Text style={styles.roadmapFormTitle}>{strings.chat.roadmapFormTitle}</Text>
            <Text style={styles.roadmapFormLabel}>{strings.chat.roadmapPurpose}</Text>
            {select(purposes, purpose, setPurpose, (value) => strings.onboarding.purposes[value])}
            <Text style={styles.roadmapFormLabel}>{strings.chat.roadmapCurrentLevel}</Text>
            {select(levels, currentLevel, setCurrentLevel, (value) => value.toUpperCase())}
            <Text style={styles.roadmapFormLabel}>{strings.chat.roadmapTargetLevel}</Text>
            {select(targetLevels, targetLevel, setTargetLevel, (value) => value.toUpperCase())}
            <TouchableOpacity accessibilityRole="button" disabled={isBusy} style={styles.roadmapFormButton} onPress={() => generate({ purpose, currentLevel, targetLevel, vocabTopics })}>
              <Text style={styles.roadmapFormButtonText}>{strings.chat.roadmapGenerate}</Text>
            </TouchableOpacity>
            <TouchableOpacity accessibilityRole="button" style={styles.roadmapFormCancel} onPress={() => setVisible(false)}>
              <Text style={styles.roadmapCardSecondary}>{strings.common.cancel}</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
        </KeyboardAvoidingView>
      </Modal>
    </>
  );
}
