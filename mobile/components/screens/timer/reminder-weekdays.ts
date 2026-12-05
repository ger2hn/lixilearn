import type { ReminderDays } from "./types";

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
