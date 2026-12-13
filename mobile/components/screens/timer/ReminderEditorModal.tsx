import { Ionicons } from "@expo/vector-icons";
import DateTimePicker from "@react-native-community/datetimepicker";
import {
  Modal,
  Platform,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import type { ReminderDays } from "./types";
import { SafeAreaView } from "react-native-safe-area-context";
import styles from "./timerStyles";
import { strings } from "@/constants/strings";
import { commonStyles } from "@/components/ui/commonStyles";

interface ReminderEditorModalProps {
  visible: boolean;
  selectedTime: Date;
  showTimePicker: boolean;
  selectedDays: ReminderDays;
  selectedCategory: string;
  categories: string[];
  onClose: () => void;
  onTimePickerOpen: () => void;
  onTimeChange: (selectedDate?: Date) => void;
  onToggleDay: (day: keyof ReminderDays) => void;
  onCategorySelect: (category: string) => void;
  onSave: () => void;
}

const selectableDays: Array<[keyof ReminderDays, string]> = [
  ["monday", strings.timer.weekdays[1]],
  ["tuesday", strings.timer.weekdays[2]],
  ["wednesday", strings.timer.weekdays[3]],
  ["thursday", strings.timer.weekdays[4]],
  ["friday", strings.timer.weekdays[5]],
  ["saturday", strings.timer.weekdays[6]],
  ["sunday", strings.timer.weekdays[0]],
];

export default function ReminderEditorModal({
  visible,
  selectedTime,
  showTimePicker,
  selectedDays,
  selectedCategory,
  categories,
  onClose,
  onTimePickerOpen,
  onTimeChange,
  onToggleDay,
  onCategorySelect,
  onSave,
}: ReminderEditorModalProps) {
  const selectedDaysCount = Object.values(selectedDays).filter(Boolean).length;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}
    >
      <View style={styles.modalContainer}>
        <SafeAreaView edges={["bottom"]} style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>{strings.timer.createReminder}</Text>
            <TouchableOpacity accessibilityRole="button" accessibilityLabel={strings.common.cancel} onPress={onClose}>
              <Ionicons name="close" size={24} color="#333" />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.modalScroll}>
            <View style={styles.fieldContainer}>
              <Text style={styles.fieldLabel}>{strings.timer.chooseTime}</Text>
              <TouchableOpacity
                style={styles.timePickerButton}
                onPress={onTimePickerOpen}
              >
                <Ionicons name="time-outline" size={22} color="#4b6cb7" />
                <Text style={styles.timePickerText}>
                  {selectedTime.toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                    hour12: false,
                  })}
                </Text>
              </TouchableOpacity>
            </View>

            {showTimePicker && (
              <DateTimePicker
                value={selectedTime}
                mode="time"
                display={Platform.OS === "ios" ? "spinner" : "default"}
                onChange={(_event, selectedDate) => onTimeChange(selectedDate)}
              />
            )}

            <View style={styles.fieldContainer}>
              <Text style={styles.fieldLabel}>{strings.timer.chooseDays}</Text>
              <View style={styles.daysSelection}>
                {selectableDays.map(([day, label]) => (
                  <TouchableOpacity
                    key={day}
                    style={[
                      styles.dayBadge,
                      selectedDays[day] ? styles.dayBadgeSelected : null,
                    ]}
                    onPress={() => onToggleDay(day)}
                  >
                    <Text
                      style={[
                        styles.dayBadgeText,
                        selectedDays[day] ? styles.dayBadgeTextSelected : null,
                      ]}
                    >
                      {label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
              <Text style={styles.daysSelected}>
                {strings.timer.daysSelected(selectedDaysCount)}
              </Text>
            </View>

            <View style={styles.fieldContainer}>
              <Text style={styles.fieldLabel}>{strings.timer.chooseSkill}</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={Platform.OS === "web"}
                style={[styles.categoriesContainer, commonStyles.horizontalScrollViewport]}
              >
                {categories.map((category) => (
                  <TouchableOpacity
                    key={category}
                    style={[
                      styles.categoryBadge,
                      selectedCategory === category
                        ? styles.categorySelected
                        : null,
                    ]}
                    onPress={() => onCategorySelect(category)}
                  >
                    <Text
                      style={[
                        styles.categoryBadgeText,
                        selectedCategory === category
                          ? styles.categorySelectedText
                          : null,
                      ]}
                    >
                      {category}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          </ScrollView>

          <TouchableOpacity style={styles.saveButton} onPress={onSave}>
            <Text style={styles.saveButtonText}>{strings.timer.createReminder}</Text>
          </TouchableOpacity>
        </SafeAreaView>
      </View>
    </Modal>
  );
}
