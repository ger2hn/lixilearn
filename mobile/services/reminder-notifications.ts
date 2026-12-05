import { Platform } from "react-native";
import * as Notifications from "expo-notifications";
import { getNotificationWeekdays } from "@/components/screens/timer/reminder-weekdays";
import type { Reminder } from "@/components/screens/timer/types";

const REMINDER_CHANNEL_ID = "study-reminders";

function logReminderDiagnostic(
  message: string,
  details?: Record<string, unknown>,
): void {
  if (__DEV__) {
    console.info(`[Reminder] ${message}`, details ?? "");
  }
}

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
    try {
      await Notifications.setNotificationChannelAsync(REMINDER_CHANNEL_ID, {
        name: "Nhắc nhở học tập",
        importance: Notifications.AndroidImportance.DEFAULT,
      });
      logReminderDiagnostic("Đã tạo/cập nhật notification channel.", {
        platform: Platform.OS,
      });
    } catch (error) {
      console.error("[Reminder] Không tạo được notification channel.", error);
      throw new Error(
        "Không thể thiết lập kênh thông báo. Hãy kiểm tra cài đặt thông báo của ứng dụng.",
      );
    }
  }

  let currentPermissions: Notifications.NotificationPermissionsStatus;
  try {
    currentPermissions = await Notifications.getPermissionsAsync();
  } catch (error) {
    console.error("[Reminder] Không đọc được trạng thái quyền thông báo.", error);
    throw new Error("Không thể kiểm tra quyền thông báo trên thiết bị.");
  }
  logReminderDiagnostic("Đã đọc trạng thái quyền thông báo.", {
    granted: currentPermissions.granted,
    status: currentPermissions.status,
    canAskAgain: currentPermissions.canAskAgain,
  });
  let permissions = currentPermissions;
  if (!currentPermissions.granted) {
    try {
      permissions = await Notifications.requestPermissionsAsync();
    } catch (error) {
      console.error("[Reminder] Yêu cầu quyền thông báo thất bại.", error);
      throw new Error("Không thể yêu cầu quyền thông báo trên thiết bị.");
    }
  }
  logReminderDiagnostic("Đã hoàn tất yêu cầu quyền thông báo.", {
    granted: permissions.granted,
    status: permissions.status,
    canAskAgain: permissions.canAskAgain,
  });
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
    console.error("[Reminder] Không lên lịch được thông báo định kỳ.", error);
    const cleanupResults = await Promise.allSettled(
      notificationIds.map((id) =>
        Notifications.cancelScheduledNotificationAsync(id),
      ),
    );
    const cleanupFailures = cleanupResults.filter(
      (result) => result.status === "rejected",
    ).length;
    if (cleanupFailures > 0) {
      console.error("[Reminder] Không hủy hết lịch tạo dở.", {
        failedCount: cleanupFailures,
      });
    }
    throw error;
  }

  logReminderDiagnostic("Đã lên lịch nhắc nhở.", {
    platform: Platform.OS,
    weekdayCount: weekdays.length,
    hour: hours,
    minute: minutes,
  });
  try {
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    const scheduledIds = new Set(scheduled.map(({ identifier }) => identifier));
    logReminderDiagnostic("Đã kiểm tra trạng thái lịch sau khi tạo.", {
      expectedCount: notificationIds.length,
      foundCount: notificationIds.filter((id) => scheduledIds.has(id)).length,
    });
  } catch (error) {
    console.error("[Reminder] Không đọc lại được lịch đã tạo.", error);
  }
  return notificationIds.join(",");
}

export async function cancelReminderNotifications(
  notificationIds: string | undefined,
): Promise<void> {
  const ids = notificationIds?.split(",").filter(Boolean) ?? [];
  for (const id of ids) {
    try {
      await Notifications.cancelScheduledNotificationAsync(id);
    } catch (error) {
      console.error("[Reminder] Không hủy được lịch thông báo.", error);
      throw new Error(
        "Không thể hủy lịch thông báo trên thiết bị. Vui lòng thử lại.",
      );
    }
  }
  logReminderDiagnostic("Đã xử lý yêu cầu hủy lịch thông báo.", {
    count: ids.length,
  });
}
