import { ScrollView, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "@/constants/theme";
import { gameStyles as styles } from "@/components/game/gameStyles";
import { strings } from "@/constants/strings";

interface GameResultsProps {
  correctCount: number;
  total: number;
  onRestart: () => void;
  onChooseAnotherLesson: () => void;
}

export default function GameResults({
  correctCount,
  total,
  onRestart,
  onChooseAnotherLesson,
}: GameResultsProps) {
  return (
    <ScrollView contentContainerStyle={styles.result} keyboardShouldPersistTaps="handled">
      <Ionicons
        name="trophy-outline"
        size={56}
        color={theme.colors.primary}
      />
      <Text style={styles.resultTitle}>{strings.game.completed}</Text>
      <Text style={styles.resultText}>
        {strings.game.result(correctCount, total)}
      </Text>
      <TouchableOpacity
        accessibilityRole="button"
        style={styles.secondaryButton}
        onPress={onRestart}
      >
        <Text style={styles.secondaryButtonText}>{strings.game.restart}</Text>
      </TouchableOpacity>
      <TouchableOpacity
        accessibilityRole="button"
        style={styles.secondaryButton}
        onPress={onChooseAnotherLesson}
      >
        <Text style={styles.secondaryButtonText}>
          {strings.game.chooseAnotherTopic}
        </Text>
      </TouchableOpacity>
    </ScrollView>
  );
}
