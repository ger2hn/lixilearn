import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import {
  Image,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import type { Reminder } from "./types";
import styles from "./timerStyles";
import { strings } from "@/constants/strings";

interface ReminderListProps {
  reminders: Reminder[];
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
}

const dayLabels: Array<[keyof Reminder["days"], string]> = [
  ["monday", strings.timer.weekdays[1]],
  ["tuesday", strings.timer.weekdays[2]],
  ["wednesday", strings.timer.weekdays[3]],
  ["thursday", strings.timer.weekdays[4]],
  ["friday", strings.timer.weekdays[5]],
  ["saturday", strings.timer.weekdays[6]],
  ["sunday", strings.timer.weekdays[0]],
];

export default function ReminderList({
  reminders,
  onToggle,
  onDelete,
}: ReminderListProps) {
  if (reminders.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <Image
          source={{
            uri: "https://d35aaqx5ub95lt.cloudfront.net/images/owls/speaking.svg",
          }}
          style={styles.emptyImage}
        />
        <Text style={styles.emptyText}>
          {strings.timer.noReminders}
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.remindersList}>
      {reminders.map((reminder) => (
        <View key={reminder.id} style={styles.reminderItem}>
          <View style={styles.reminderInfo}>
            <View style={styles.reminderTimeContainer}>
              <MaterialCommunityIcons
                name="clock-outline"
                size={22}
                color="#4b6cb7"
              />
              <Text style={styles.reminderTime}>{reminder.time}</Text>
            </View>

            <View style={styles.reminderDetails}>
              <View style={styles.categoryTag}>
                <Text style={styles.categoryText}>{reminder.category}</Text>
              </View>
              <View style={styles.daysContainer}>
                {dayLabels.map(
                  ([day, label]) =>
                    reminder.days[day] && (
                      <Text key={day} style={styles.dayIndicator}>
                        {label}
                      </Text>
                    ),
                )}
              </View>
            </View>
          </View>

          <View style={styles.reminderActions}>
            <Switch
              value={reminder.active}
              onValueChange={() => onToggle(reminder.id)}
              trackColor={{ false: "#D1D1D6", true: "#58CC02" }}
              thumbColor="#FFFFFF"
            />
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={strings.timer.deleteReminder}
              style={styles.deleteButton}
              onPress={() => onDelete(reminder.id)}
            >
              <Ionicons name="trash-outline" size={22} color="#FF3B30" />
            </TouchableOpacity>
          </View>
        </View>
      ))}
    </View>
  );
}
