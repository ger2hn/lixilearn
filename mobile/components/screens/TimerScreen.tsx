import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { Alert, ScrollView, Text, TouchableOpacity, View } from "react-native";
import ReminderEditorModal from "./timer/ReminderEditorModal";
import ReminderList from "./timer/ReminderList";
import TimerSummary from "./timer/TimerSummary";
import styles from "./timer/timerStyles";
import type { Reminder, ReminderDays } from "./timer/types";
import { useTimerData } from "./timer/useTimerData";
import {
  cancelReminderNotifications,
  scheduleReminderNotification,
} from "@/services/reminder-notifications";

const categories = ["Từ vựng", "Ngữ pháp", "Đọc hiểu", "Nghe", "Nói"];

function getErrorMessage(error: unknown): string {
  return error instanceof Error
    ? `${error.message}\nChi tiết kỹ thuật đã được ghi trong log phát triển.`
    : "Không xác định được lỗi khi xử lý nhắc nhở. Vui lòng thử lại.";
}

export default function TimerScreen() {
  const {
    reminders,
    setReminders,
    saveReminders,
    streakCount,
    weeklyProgress,
    updateStreak,
  } = useTimerData();
  const [selectedTime, setSelectedTime] = useState(new Date());
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [selectedDays, setSelectedDays] = useState<ReminderDays>({
    monday: true,
    tuesday: true,
    wednesday: true,
    thursday: true,
    friday: true,
    saturday: true,
    sunday: true,
  });
  const [selectedCategory, setSelectedCategory] = useState("Từ vựng");

  const addReminder = async (): Promise<void> => {
    const time = selectedTime.toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });
    const newReminder: Reminder = {
      id: Date.now().toString(),
      time,
      active: true,
      days: { ...selectedDays },
      category: selectedCategory,
    };

    try {
      const notificationId = await scheduleReminderNotification(newReminder);
      if (!notificationId) {
        Alert.alert(
          "Cần quyền thông báo",
          "Hãy cho phép LixiLearn gửi thông báo trong phần cài đặt của điện thoại.",
        );
        return;
      }

      newReminder.notificationId = notificationId;
      const updatedReminders = [...reminders, newReminder];
      setReminders(updatedReminders);
      await saveReminders(updatedReminders);
      setShowModal(false);
      Alert.alert("Thành công", `Đã tạo nhắc nhở học tiếng Anh lúc ${time}`);
    } catch (error) {
      console.error("[Reminder] Tạo nhắc nhở thất bại.", error);
      Alert.alert("Không thể tạo nhắc nhở", getErrorMessage(error));
    }
  };

  const deleteReminder = async (id: string): Promise<void> => {
    const reminder = reminders.find((item) => item.id === id);
    try {
      await cancelReminderNotifications(reminder?.notificationId);
      const updatedReminders = reminders.filter((item) => item.id !== id);
      setReminders(updatedReminders);
      await saveReminders(updatedReminders);
    } catch (error) {
      console.error("[Reminder] Xóa nhắc nhở thất bại.", error);
      Alert.alert("Không thể xóa nhắc nhở", getErrorMessage(error));
    }
  };

  const toggleReminder = async (id: string): Promise<void> => {
    const reminder = reminders.find((item) => item.id === id);
    if (!reminder) return;

    try {
      let updatedReminder: Reminder;
      if (reminder.active) {
        await cancelReminderNotifications(reminder.notificationId);
        updatedReminder = {
          ...reminder,
          active: false,
          notificationId: undefined,
        };
      } else {
        const notificationId = await scheduleReminderNotification({
          ...reminder,
          active: true,
        });
        if (!notificationId) {
          Alert.alert(
            "Cần quyền thông báo",
            "Hãy cho phép LixiLearn gửi thông báo trong phần cài đặt của điện thoại.",
          );
          return;
        }
        updatedReminder = { ...reminder, active: true, notificationId };
      }

      const updatedReminders = reminders.map((item) =>
        item.id === id ? updatedReminder : item,
      );
      setReminders(updatedReminders);
      await saveReminders(updatedReminders);
    } catch (error) {
      console.error("[Reminder] Cập nhật nhắc nhở thất bại.", error);
      Alert.alert("Không thể cập nhật nhắc nhở", getErrorMessage(error));
    }
  };

  const toggleDay = (day: keyof ReminderDays): void => {
    setSelectedDays((previous) => ({
      ...previous,
      [day]: !previous[day],
    }));
  };

  const onTimeChange = (selectedDate?: Date): void => {
    setShowTimePicker(false);
    if (selectedDate) {
      setSelectedTime(selectedDate);
    }
  };

  const simulateCompletedLesson = async (): Promise<void> => {
    await updateStreak();
    Alert.alert(
      "Bài học hoàn thành!",
      `Chúc mừng! Bạn đã duy trì ${streakCount} ngày liên tiếp.`,
      [{ text: "Tuyệt vời!" }],
    );
  };

  return (
    <View style={styles.container}>
      <TimerSummary
        streakCount={streakCount}
        weeklyProgress={weeklyProgress}
        onCompleteLesson={simulateCompletedLesson}
      />

      <View style={styles.remindersSection}>
        <Text style={styles.sectionTitle}>Nhắc nhở của bạn</Text>
        <ScrollView style={styles.remindersContainer}>
          <ReminderList
            reminders={reminders}
            onToggle={toggleReminder}
            onDelete={deleteReminder}
          />
        </ScrollView>
      </View>

      <TouchableOpacity
        style={styles.addButton}
        onPress={() => setShowModal(true)}
      >
        <Ionicons name="add" size={32} color="#FFFFFF" />
      </TouchableOpacity>

      <ReminderEditorModal
        visible={showModal}
        selectedTime={selectedTime}
        showTimePicker={showTimePicker}
        selectedDays={selectedDays}
        selectedCategory={selectedCategory}
        categories={categories}
        onClose={() => setShowModal(false)}
        onTimePickerOpen={() => setShowTimePicker(true)}
        onTimeChange={onTimeChange}
        onToggleDay={toggleDay}
        onCategorySelect={setSelectedCategory}
        onSave={addReminder}
      />
    </View>
  );
}
