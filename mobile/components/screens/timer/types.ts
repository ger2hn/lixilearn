export interface ReminderDays {
  monday: boolean;
  tuesday: boolean;
  wednesday: boolean;
  thursday: boolean;
  friday: boolean;
  saturday: boolean;
  sunday: boolean;
}

export interface Reminder {
  id: string;
  time: string;
  active: boolean;
  days: ReminderDays;
  notificationId?: string;
  category: string;
}
