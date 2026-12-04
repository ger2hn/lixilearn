import { Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "@/constants/theme";
import { gameStyles as styles } from "@/components/game/gameStyles";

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
    <View style={styles.result}>
      <Ionicons
        name="trophy-outline"
        size={56}
        color={theme.colors.primary}
      />
      <Text style={styles.resultTitle}>Hoàn thành bài luyện tập</Text>
      <Text style={styles.resultText}>
        Bạn trả lời đúng {correctCount}/{total} câu.
      </Text>
      <TouchableOpacity
        accessibilityRole="button"
        style={styles.secondaryButton}
        onPress={onRestart}
      >
        <Text style={styles.secondaryButtonText}>Làm lại</Text>
      </TouchableOpacity>
      <TouchableOpacity
        accessibilityRole="button"
        style={styles.secondaryButton}
        onPress={onChooseAnotherLesson}
      >
        <Text style={styles.secondaryButtonText}>Chọn chủ đề khác</Text>
      </TouchableOpacity>
    </View>
  );
}
