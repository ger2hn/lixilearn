import { FontAwesome5 } from "@expo/vector-icons";
import { Image, Text, TouchableOpacity, View } from "react-native";
import styles from "./timerStyles";
import { strings } from "@/constants/strings";

interface TimerSummaryProps {
  streakCount: number;
  weeklyProgress: number[];
  onCompleteLesson: () => void;
  completedToday: boolean;
  streakLoading: boolean;
  completionPending: boolean;
}

const weekDays = strings.timer.weekdays;

export default function TimerSummary({
  streakCount,
  weeklyProgress,
  onCompleteLesson,
  completedToday,
  streakLoading,
  completionPending,
}: TimerSummaryProps) {
  return (
    <>
      <View style={styles.header}>
        <Text style={styles.title}>{strings.timer.title}</Text>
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
          <Text style={styles.streakLabel}>{strings.timer.days}</Text>
        </View>

        <TouchableOpacity
          style={styles.completeButton}
          onPress={onCompleteLesson}
          disabled={completedToday || streakLoading || completionPending}
        >
          <Text style={styles.completeButtonText}>
            {completedToday ? strings.timer.completedToday : completionPending ? strings.timer.streakSaving : strings.timer.completeLesson}
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.weeklyProgress}>
        <Text style={styles.sectionTitle}>{strings.timer.weeklyProgress}</Text>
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
