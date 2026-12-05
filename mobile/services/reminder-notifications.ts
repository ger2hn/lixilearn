import { Platform } from "react-native";
import * as Notifications from "expo-notifications";
import { getNotificationWeekdays } from "@/components/screens/timer/reminder-weekdays";
import type { Reminder } from "@/components/screens/timer/types";

const REMINDER_CHANNEL_ID = "study-reminders";

export async function scheduleReminderNotification(
  reminder: Reminder,
): Promise<string | null> {
  const weekdays = getNotificationWeekdays(reminder.days);
  if (weekdays.length === 0) {
    throw new Error("Hãy chọn ít nhất một ngày trong tuần.");
  }

  const [hours, minutes] = reminder.time.split(":").map(Number);
  if (
    !Number.isInteger(hours) ||
    !Number.isInteger(minutes) ||
    hours < 0 ||
    hours > 23 ||
    minutes < 0 ||
    minutes > 59
  ) {
    throw new Error("Thời gian nhắc nhở không hợp lệ.");
  }

  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync(REMINDER_CHANNEL_ID, {
      name: "Nhắc nhở học tập",
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  }

  const currentPermissions = await Notifications.getPermissionsAsync();
  const permissions = currentPermissions.granted
    ? currentPermissions
    : await Notifications.requestPermissionsAsync();
  if (!permissions.granted) {
    return null;
  }

  const messages = [
    "Đã đến giờ học tiếng Anh rồi! 🇬🇧",
    "Bạn ơi, hãy dành 10 phút học tiếng Anh nào!",
    "Streak của bạn sẽ mất nếu không học hôm nay đấy!",
    `Đã đến giờ học ${reminder.category} rồi!`,
    "Bạn còn nhớ cam kết học tiếng Anh không?",
  ];
  const body = messages[Math.floor(Math.random() * messages.length)];
  const notificationIds: string[] = [];

  try {
    for (const weekday of weekdays) {
      const id = await Notifications.scheduleNotificationAsync({
        content: {
          title: "⏰ LixiLearn AI nhắc bạn học tiếng Anh!",
          body,
          sound: "1.wav",
          badge: 1,
          data: { screen: "Learning" },
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.CALENDAR,
          channelId: REMINDER_CHANNEL_ID,
          hour: hours,
          minute: minutes,
          weekday,
          repeats: true,
        },
      });
      notificationIds.push(id);
    }
  } catch (error) {
    await Promise.all(
      notificationIds.map((id) =>
        Notifications.cancelScheduledNotificationAsync(id),
      ),
    );
    throw error;
  }

  return notificationIds.join(",");
}

export async function cancelReminderNotifications(
  notificationIds: string | undefined,
): Promise<void> {
  const ids = notificationIds?.split(",").filter(Boolean) ?? [];
  for (const id of ids) {
    await Notifications.cancelScheduledNotificationAsync(id);
  }
}
