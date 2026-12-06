import { SchedulableTriggerInputTypes } from "expo-notifications";
import {
  buildReminderTriggers,
  getNotificationWeekdays,
} from "./reminder-weekdays";
import type { ReminderDays } from "./types";

jest.mock("expo-notifications", () => ({
  SchedulableTriggerInputTypes: { DAILY: "daily", WEEKLY: "weekly" },
}));

const allDays: ReminderDays = {
  monday: true,
  tuesday: true,
  wednesday: true,
  thursday: true,
  friday: true,
  saturday: true,
  sunday: true,
};

describe("getNotificationWeekdays", () => {
  it("maps selected days to Expo weekday values", () => {
    expect(getNotificationWeekdays(allDays)).toEqual([2, 3, 4, 5, 6, 7, 1]);
  });

  it("uses 1 for Sunday and allows no selected days", () => {
    expect(
      getNotificationWeekdays({
        ...allDays,
        monday: false,
        tuesday: false,
        wednesday: false,
        thursday: false,
        friday: false,
        saturday: false,
        sunday: true,
      }),
    ).toEqual([1]);
    expect(
      getNotificationWeekdays({
        ...allDays,
        monday: false,
        tuesday: false,
        wednesday: false,
        thursday: false,
        friday: false,
        saturday: false,
        sunday: false,
      }),
    ).toEqual([]);
  });
});

describe("buildReminderTriggers", () => {
  it("builds a weekly trigger per selected day and includes the channel", () => {
    expect(
      buildReminderTriggers(
        { ...allDays, monday: false, wednesday: false, friday: false, saturday: false, sunday: false },
        9,
        30,
        "study-reminders",
      ),
    ).toEqual([
      {
        type: SchedulableTriggerInputTypes.WEEKLY,
        weekday: 3,
        hour: 9,
        minute: 30,
        channelId: "study-reminders",
      },
      {
        type: SchedulableTriggerInputTypes.WEEKLY,
        weekday: 5,
        hour: 9,
        minute: 30,
        channelId: "study-reminders",
      },
    ]);
  });

  it("uses a daily trigger when all days are selected", () => {
    expect(buildReminderTriggers(allDays, 7, 5, "study-reminders")).toEqual([
      {
        type: SchedulableTriggerInputTypes.DAILY,
        hour: 7,
        minute: 5,
        channelId: "study-reminders",
      },
    ]);
  });
});
