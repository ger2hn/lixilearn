import { Ionicons } from "@expo/vector-icons";
import { useEffect, useRef, useState } from "react";
import { Alert, Platform, ScrollView, Text, TouchableOpacity, View } from "react-native";
import ReminderEditorModal from "./timer/ReminderEditorModal";
import ReminderList from "./timer/ReminderList";
import TimerSummary from "./timer/TimerSummary";
import styles from "./timer/timerStyles";
import type { Reminder, ReminderDays } from "./timer/types";
import { useTimerData } from "./timer/useTimerData";
import {
  cancelReminderNotifications,
  getScheduledReminderNotificationIds,
  scheduleReminderNotification,
} from "@/services/reminder-notifications";
import { strings } from "@/constants/strings";
import ConfirmDialog from "@/components/ui/ConfirmDialog";

const categories = [...strings.timer.categories];

function getErrorMessage(error: unknown): string {
  return error instanceof Error
    ? `${error.message}\nChi tiết kỹ thuật đã được ghi trong log phát triển.`
    : "Không xác định được lỗi khi xử lý nhắc nhở. Vui lòng thử lại.";
}

export default function TimerScreen() {
  const {
    reminders,
    remindersLoaded,
    remindersSynced,
    setReminders,
    saveReminders,
    streakCount,
    weeklyProgress,
    completedToday,
    streakLoading,
    completionPending,
    streakError,
    retryStreak,
    completeStudyDay,
  } = useTimerData();
  const [selectedTime, setSelectedTime] = useState(new Date());
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [showLessonComplete, setShowLessonComplete] = useState(false);
  const [operationNotice, setOperationNotice] = useState<string | null>(null);
  const [selectedDays, setSelectedDays] = useState<ReminderDays>({
    monday: true,
    tuesday: true,
    wednesday: true,
    thursday: true,
    friday: true,
    saturday: true,
    sunday: true,
  });
  const [selectedCategory, setSelectedCategory] = useState<string>(categories[0]);
  const repairingRef = useRef(false);

  useEffect(() => {
    if (!remindersLoaded || repairingRef.current) return;
    const activeReminders = reminders.filter((reminder) => reminder.active);
    if (activeReminders.length === 0) return;
    repairingRef.current = true;
    let isMounted = true;
    const restoreSchedules = async (): Promise<void> => {
      const updatedReminders = [...reminders];
      let changed = false;
      let scheduledIds: Set<string>;
      try {
        scheduledIds = await getScheduledReminderNotificationIds();
      } catch (error) {
        if (isMounted) {
          Alert.alert(strings.timer.updateFailed, getErrorMessage(error));
        }
        return;
      }
      for (const reminder of activeReminders) {
        const existingIds = reminder.notificationId?.split(",").filter(Boolean) ?? [];
        if (existingIds.length > 0 && existingIds.every((id) => scheduledIds.has(id))) {
          continue;
        }
        if (existingIds.length > 0) {
          try {
            await cancelReminderNotifications(reminder.notificationId);
          } catch (error) {
            console.error("[Reminder] Unable to cancel stale notification IDs.", error);
          }
        }
        try {
          const notificationId = await scheduleReminderNotification(reminder);
          if (!notificationId) {
            if (isMounted) {
              Alert.alert(
                strings.timer.permissionTitle,
                strings.timer.permissionMessage,
              );
            }
            continue;
          }
          if (!isMounted) {
            await cancelReminderNotifications(notificationId);
            return;
          }
          const index = updatedReminders.findIndex(
            (item) => item.id === reminder.id,
          );
          if (index >= 0) {
            updatedReminders[index] = { ...reminder, notificationId };
            changed = true;
          }
        } catch (error) {
          console.error("[Reminder] Không thể khôi phục lịch nhắc nhở.", error);
          if (isMounted) {
            Alert.alert(strings.timer.updateFailed, getErrorMessage(error));
          }
        }
      }
      if (changed && isMounted) {
        setReminders(updatedReminders);
        await saveReminders(updatedReminders);
      }
    };
    void restoreSchedules().finally(() => {
      repairingRef.current = false;
    });
    return () => {
      isMounted = false;
    };
  }, [reminders, remindersLoaded]);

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
      const notificationId = Platform.OS === "web" ? null : await scheduleReminderNotification(newReminder);
      if (Platform.OS !== "web" && !notificationId) {
        Alert.alert(
          strings.timer.permissionTitle,
          strings.timer.permissionMessage,
        );
        return;
      }

      if (notificationId) newReminder.notificationId = notificationId;
      const updatedReminders = [...reminders, newReminder];
      setReminders(updatedReminders);
      await saveReminders(updatedReminders);
      setShowModal(false);
      Alert.alert(strings.timer.successTitle, strings.timer.createdAt(time));
    } catch (error) {
      console.error("[Reminder] Tạo nhắc nhở thất bại.", error);
      Alert.alert(strings.timer.createFailed, getErrorMessage(error));
    }
  };

  const deleteReminder = async (id: string): Promise<void> => {
    const previous = reminders;
    const reminder = reminders.find((item) => item.id === id);
    try {
      await cancelReminderNotifications(reminder?.notificationId);
      const updatedReminders = reminders.filter((item) => item.id !== id);
      setReminders(updatedReminders);
      await saveReminders(updatedReminders);
      setOperationNotice(strings.common.deleteSucceeded);
    } catch (error) {
      setReminders(previous);
      setOperationNotice(strings.timer.deleteFailed);
      console.error("[Reminder] Xóa nhắc nhở thất bại.", error);
      Alert.alert(strings.timer.deleteFailed, getErrorMessage(error));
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
        const notificationId = Platform.OS === "web" ? null : await scheduleReminderNotification({
          ...reminder,
          active: true,
        });
        if (Platform.OS !== "web" && !notificationId) {
          Alert.alert(
            strings.timer.permissionTitle,
            strings.timer.permissionMessage,
          );
          return;
        }
        updatedReminder = { ...reminder, active: true, notificationId: notificationId ?? undefined };
      }

      const updatedReminders = reminders.map((item) =>
        item.id === id ? updatedReminder : item,
      );
      setReminders(updatedReminders);
      await saveReminders(updatedReminders);
    } catch (error) {
      console.error("[Reminder] Cập nhật nhắc nhở thất bại.", error);
      Alert.alert(strings.timer.updateFailed, getErrorMessage(error));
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
    try {
      await completeStudyDay();
      setShowLessonComplete(true);
    } catch {
      setShowLessonComplete(false);
    }
  };

  return (
    <View style={styles.container}>
      <ScrollView style={styles.screenScroll} contentContainerStyle={styles.screenScrollContent} keyboardShouldPersistTaps="handled">
        <TimerSummary
          streakCount={streakCount}
          weeklyProgress={weeklyProgress}
          completedToday={completedToday}
          streakLoading={streakLoading}
          completionPending={completionPending}
          onCompleteLesson={simulateCompletedLesson}
        />
        {streakLoading ? <Text style={styles.sectionTitle}>{strings.timer.streakLoading}</Text> : null}
        {streakError ? (
          <View>
            <Text style={styles.sectionTitle}>{streakError === "complete" ? strings.timer.streakFailed : strings.timer.streakLoadFailed}</Text>
            <TouchableOpacity onPress={() => void retryStreak()}><Text style={styles.sectionTitle}>{strings.timer.retryStreak}</Text></TouchableOpacity>
          </View>
        ) : null}
        {remindersLoaded && !remindersSynced ? <Text style={styles.sectionTitle}>{strings.timer.remindersUnsynced}</Text> : null}
        {operationNotice ? <Text style={styles.sectionTitle}>{operationNotice}</Text> : null}

        <View style={styles.remindersSection}>
          <Text style={styles.sectionTitle}>{strings.timer.reminders}</Text>
          <ReminderList
            reminders={reminders}
            onToggle={toggleReminder}
            onDelete={deleteReminder}
          />
        </View>
      </ScrollView>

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
      <ConfirmDialog
        visible={showLessonComplete}
        title={strings.timer.lessonCompleted}
        message={strings.timer.streakMessage(streakCount)}
        confirmLabel={strings.timer.great}
        hideCancel
        onCancel={() => setShowLessonComplete(false)}
        onConfirm={() => setShowLessonComplete(false)}
      />
    </View>
  );
}
