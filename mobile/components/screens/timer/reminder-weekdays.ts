import type { ReminderDays } from "./types";
import {
  SchedulableTriggerInputTypes,
  type DailyTriggerInput,
  type WeeklyTriggerInput,
} from "expo-notifications";

const EXPO_WEEKDAYS: ReadonlyArray<[keyof ReminderDays, number]> = [
  ["monday", 2],
  ["tuesday", 3],
  ["wednesday", 4],
  ["thursday", 5],
  ["friday", 6],
  ["saturday", 7],
  ["sunday", 1],
];

export function getNotificationWeekdays(days: ReminderDays): number[] {
  return EXPO_WEEKDAYS.filter(([day]) => days[day]).map(([, weekday]) => weekday);
}

export function buildReminderTriggers(
  days: ReminderDays,
  hour: number,
  minute: number,
  channelId: string,
): Array<DailyTriggerInput | WeeklyTriggerInput> {
  const weekdays = getNotificationWeekdays(days);
  if (weekdays.length === 7) {
    return [{
      type: SchedulableTriggerInputTypes.DAILY,
      hour,
      minute,
      channelId,
    }];
  }

  return weekdays.map((weekday) => ({
    type: SchedulableTriggerInputTypes.WEEKLY,
    weekday,
    hour,
    minute,
    channelId,
  }));
}
