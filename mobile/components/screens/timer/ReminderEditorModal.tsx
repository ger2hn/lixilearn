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
import styles from "./timerStyles";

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
  ["monday", "T2"],
  ["tuesday", "T3"],
  ["wednesday", "T4"],
  ["thursday", "T5"],
  ["friday", "T6"],
  ["saturday", "T7"],
  ["sunday", "CN"],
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
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Tạo nhắc nhở học tập</Text>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={24} color="#333" />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.modalScroll}>
            <View style={styles.fieldContainer}>
              <Text style={styles.fieldLabel}>Chọn thời gian</Text>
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
              <Text style={styles.fieldLabel}>Chọn ngày trong tuần</Text>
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
                Đã chọn {selectedDaysCount} ngày
              </Text>
            </View>

            <View style={styles.fieldContainer}>
              <Text style={styles.fieldLabel}>Chọn kỹ năng</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.categoriesContainer}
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
            <Text style={styles.saveButtonText}>Tạo nhắc nhở</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}
