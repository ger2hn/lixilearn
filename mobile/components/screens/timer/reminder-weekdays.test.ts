import { getNotificationWeekdays } from "./reminder-weekdays";
import type { ReminderDays } from "./types";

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
  it("maps selected days to Expo calendar values", () => {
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
