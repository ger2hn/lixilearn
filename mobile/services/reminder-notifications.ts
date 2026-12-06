import { Platform } from "react-native";
import * as Notifications from "expo-notifications";
import { buildReminderTriggers } from "@/components/screens/timer/reminder-weekdays";
import type { Reminder } from "@/components/screens/timer/types";
import { strings } from "@/constants/strings";

const REMINDER_CHANNEL_ID = "study-reminders";

function logReminderDiagnostic(
  message: string,
  details?: Record<string, unknown>,
): void {
  if (__DEV__) console.info(`[Reminder] ${message}`, details ?? "");
}

async function ensureReminderPermission(): Promise<boolean> {
  if (Platform.OS === "android") {
    try {
      await Notifications.setNotificationChannelAsync(REMINDER_CHANNEL_ID, {
        name: strings.timer.channelName,
        importance: Notifications.AndroidImportance.DEFAULT,
      });
      logReminderDiagnostic("Đã tạo/cập nhật kênh thông báo.", {
        platform: Platform.OS,
      });
    } catch (error) {
      console.error("[Reminder] Không tạo được kênh thông báo.", error);
      throw new Error(strings.timer.channelSetupFailed);
    }
  }

  let permissions: Notifications.NotificationPermissionsStatus;
  try {
    permissions = await Notifications.getPermissionsAsync();
  } catch (error) {
    console.error("[Reminder] Không đọc được trạng thái quyền thông báo.", error);
    throw new Error(strings.timer.permissionCheckFailed);
  }
  logReminderDiagnostic("Đã đọc trạng thái quyền thông báo.", {
    granted: permissions.granted,
    status: permissions.status,
    canAskAgain: permissions.canAskAgain,
  });
  if (!permissions.granted) {
    try {
      permissions = await Notifications.requestPermissionsAsync();
    } catch (error) {
      console.error("[Reminder] Yêu cầu quyền thông báo thất bại.", error);
      throw new Error(strings.timer.permissionRequestFailed);
    }
  }
  logReminderDiagnostic("Đã hoàn tất yêu cầu quyền thông báo.", {
    granted: permissions.granted,
    status: permissions.status,
    canAskAgain: permissions.canAskAgain,
  });
  return permissions.granted;
}

export async function scheduleReminderNotification(
  reminder: Reminder,
): Promise<string | null> {
  const [hours, minutes] = reminder.time.split(":").map(Number);
  if (
    !Number.isInteger(hours) ||
    !Number.isInteger(minutes) ||
    hours < 0 ||
    hours > 23 ||
    minutes < 0 ||
    minutes > 59
  ) {
    throw new Error(strings.timer.invalidTime);
  }
  const triggers = buildReminderTriggers(
    reminder.days,
    hours,
    minutes,
    REMINDER_CHANNEL_ID,
  );
  if (triggers.length === 0) throw new Error(strings.timer.selectDayRequired);
  if (!(await ensureReminderPermission())) return null;

  const notificationMessage = strings.timer.notificationBodies[
    Math.floor(Math.random() * strings.timer.notificationBodies.length)
  ];
  const body = typeof notificationMessage === "function"
    ? notificationMessage(reminder.category)
    : notificationMessage;
  const notificationIds: string[] = [];

  try {
    for (const trigger of triggers) {
      const id = await Notifications.scheduleNotificationAsync({
        content: {
          title: strings.timer.notificationTitle,
          body,
          sound: "1.wav",
          badge: 1,
          data: { screen: "Learning" },
        },
        trigger,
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
    throw new Error(strings.timer.scheduleFailed);
  }

  logReminderDiagnostic("Đã lên lịch nhắc nhở.", {
    platform: Platform.OS,
    triggerCount: notificationIds.length,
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

export async function scheduleTestNotification(): Promise<string | null> {
  if (!(await ensureReminderPermission())) return null;
  try {
    return await Notifications.scheduleNotificationAsync({
      content: {
        title: strings.timer.testNotificationTitle,
        body: strings.timer.testNotificationBody,
        sound: "1.wav",
        data: { screen: "Learning", test: true },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds: 5,
        channelId: REMINDER_CHANNEL_ID,
      },
    });
  } catch (error) {
    console.error("[Reminder] Không lên lịch được thông báo thử.", error);
    throw new Error(strings.timer.testNotificationFailed);
  }
}

export async function getScheduledReminderNotificationIds(): Promise<Set<string>> {
  try {
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    return new Set(scheduled.map(({ identifier }) => identifier));
  } catch (error) {
    console.error("[Reminder] Không đọc được danh sách lịch thông báo.", error);
    throw new Error(strings.timer.scheduleReadFailed);
  }
}

export async function cancelReminderNotifications(
  notificationIds: string | undefined,
): Promise<void> {
  const ids = notificationIds?.split(",").filter(Boolean) ?? [];
  const failures: unknown[] = [];
  for (const id of ids) {
    try {
      await Notifications.cancelScheduledNotificationAsync(id);
    } catch (error) {
      console.error("[Reminder] Không hủy được lịch thông báo.", error);
      failures.push(error);
    }
  }
  if (failures.length > 0) throw new Error(strings.timer.cancelFailed);
  logReminderDiagnostic("Đã xử lý yêu cầu hủy lịch thông báo.", {
    count: ids.length,
  });
}
