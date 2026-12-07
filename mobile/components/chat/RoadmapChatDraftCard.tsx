import { ActivityIndicator, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import type { RoadmapDraftResponse } from "@/services/api";
import { strings } from "@/constants/strings";
import { theme } from "@/constants/theme";
import { chatStyles as styles } from "@/components/chat/chatStyles";

export default function RoadmapChatDraftCard({
  response,
  saved,
  isSaving,
  error,
  onSave,
  onOpen,
}: {
  response: RoadmapDraftResponse;
  saved: boolean;
  isSaving: boolean;
  error?: string | null;
  onSave: () => void;
  onOpen: () => void;
}) {
  return (
    <View style={styles.roadmapCard}>
      <Text style={styles.roadmapCardTitle}>{response.draft.title}</Text>
      {response.generatedBy === "template" ? <Text style={styles.roadmapBadge}>{strings.roadmaps.templateTag}</Text> : null}
      {response.draft.steps.map((step) => (
        <View key={step.id} style={styles.roadmapCardStep}>
          <Ionicons name="square-outline" size={theme.sizes.icon} color={theme.colors.border} />
          <Text style={styles.roadmapStepText}>{step.order}. {step.title}</Text>
        </View>
      ))}
      {error ? <Text accessibilityRole="alert" style={styles.roadmapError}>{error}</Text> : null}
      {saved ? (
        <TouchableOpacity accessibilityRole="button" style={styles.roadmapCardAction} onPress={onOpen}>
          <Text style={styles.roadmapCardActionText}>{strings.chat.roadmapOpen}</Text>
        </TouchableOpacity>
      ) : (
        <TouchableOpacity accessibilityRole="button" disabled={isSaving} style={styles.roadmapCardAction} onPress={onSave}>
          {isSaving ? <ActivityIndicator color={theme.colors.white} /> : <Text style={styles.roadmapCardActionText}>{error ? strings.common.retry : strings.chat.roadmapSave}</Text>}
        </TouchableOpacity>
      )}
    </View>
  );
}
