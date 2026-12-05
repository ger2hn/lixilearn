import { FontAwesome5 } from "@expo/vector-icons";
import { Image, Text, TouchableOpacity, View } from "react-native";
import styles from "./timerStyles";

interface TimerSummaryProps {
  streakCount: number;
  weeklyProgress: number[];
  onCompleteLesson: () => void;
}

const weekDays = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];

export default function TimerSummary({
  streakCount,
  weeklyProgress,
  onCompleteLesson,
}: TimerSummaryProps) {
  return (
    <>
      <View style={styles.header}>
        <Text style={styles.title}>Lịch học tiếng Anh</Text>
        <Image
          source={{
            uri: "https://d35aaqx5ub95lt.cloudfront.net/images/owls/speaking.svg",
          }}
          style={styles.mascot}
        />
      </View>

      <View style={styles.streakContainer}>
        <View style={styles.streakInfo}>
          <FontAwesome5 name="fire" size={24} color="#FF9500" />
          <Text style={styles.streakText}>{streakCount}</Text>
          <Text style={styles.streakLabel}>ngày</Text>
        </View>

        <TouchableOpacity
          style={styles.completeButton}
          onPress={onCompleteLesson}
        >
          <Text style={styles.completeButtonText}>
            Hoàn thành bài học hôm nay
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.weeklyProgress}>
        <Text style={styles.sectionTitle}>Tiến độ tuần này</Text>
        <View style={styles.progressContainer}>
          {weekDays.map((day, index) => (
            <View key={day} style={styles.progressDay}>
              <View style={styles.progressBarContainer}>
                <View
                  style={[
                    styles.progressBar,
                    { height: `${Math.min(100, weeklyProgress[index] * 20)}%` },
                  ]}
                />
              </View>
              <Text style={styles.progressDayText}>{day}</Text>
            </View>
          ))}
        </View>
      </View>
    </>
  );
}
