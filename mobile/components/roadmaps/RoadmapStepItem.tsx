import { Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import type { RoadmapStep } from "@/services/api";
import { theme } from "@/constants/theme";
import { roadmapStyles as styles } from "@/components/roadmaps/roadmapStyles";

export default function RoadmapStepItem({
  step,
  pending,
  onToggle,
  onOpen,
}: {
  step: RoadmapStep;
  pending: boolean;
  onToggle: () => void;
  onOpen: () => void;
}) {
  return (
    <View style={styles.stepRow}>
      <TouchableOpacity
        accessibilityRole="checkbox"
        accessibilityState={{ checked: Boolean(step.done), disabled: pending }}
        style={styles.checkbox}
        disabled={pending}
        onPress={onToggle}
      >
        {step.done ? <Ionicons name="checkmark" size={theme.sizes.icon} color={theme.colors.success} /> : null}
      </TouchableOpacity>
      <TouchableOpacity accessibilityRole="button" style={styles.stepButton} onPress={onOpen}>
        <Text style={[styles.stepTitle, step.done && styles.checkedStep]}>{step.title}</Text>
        {step.description ? <Text style={styles.stepDescription}>{step.description}</Text> : null}
      </TouchableOpacity>
    </View>
  );
}
