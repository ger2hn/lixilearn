import { useEffect, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import type { Reminder } from "./types";
import { api } from "@/services/api";
import { isMockMode } from "@/services/api";
import { getFirebaseAuth } from "@/services/firebase";

const reminderCacheKey = (): string => `englishReminders:${isMockMode ? "mock" : getFirebaseAuth().currentUser?.uid ?? "signed-out"}`;
const reminderPendingKey = (): string => `${reminderCacheKey()}:pending`;

export function useTimerData() {
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [remindersLoaded, setRemindersLoaded] = useState(false);
  const [remindersSynced, setRemindersSynced] = useState(true);
  const [streakCount, setStreakCount] = useState(0);
  const [lastLearned, setLastLearned] = useState<string | null>(null);
  const [weeklyProgress, setWeeklyProgress] = useState<number[]>([
    0, 0, 0, 0, 0, 0, 0,
  ]);

  useEffect(() => {
    let isMounted = true;

    const loadReminders = async (): Promise<void> => {
      try {
        const remote = await api.getReminderSettings();
        const key = reminderCacheKey();
        const cached = await AsyncStorage.getItem(key);
        const pending = await AsyncStorage.getItem(reminderPendingKey());
        if (pending === "true" && cached) {
          const queued = JSON.parse(cached) as Reminder[];
          await api.saveReminderSettings(queued.map(({ id, time, active, days, category }) => ({ id, time, active, days, category })) as unknown as Array<{ id: string; time: string; active: boolean; days: Record<string, boolean>; category: string }>);
          await AsyncStorage.removeItem(reminderPendingKey());
          if (isMounted) setRemindersSynced(true);
          if (isMounted) setReminders(queued);
        } else if (!remote.reminders.length && cached) {
          const pending = JSON.parse(cached) as Reminder[];
          await api.saveReminderSettings(pending.map(({ id, time, active, days, category }) => ({ id, time, active, days, category })) as unknown as Array<{ id: string; time: string; active: boolean; days: Record<string, boolean>; category: string }>);
          if (isMounted) setRemindersSynced(true);
          if (isMounted) setReminders(pending);
        } else {
          if (isMounted) setReminders(remote.reminders as unknown as Reminder[]);
          await AsyncStorage.setItem(key, JSON.stringify(remote.reminders));
        }
      } catch (error) {
        if (isMounted) setRemindersSynced(false);
        const cached = await AsyncStorage.getItem(reminderCacheKey());
        if (isMounted && cached) setReminders(JSON.parse(cached));
        if (isMounted) console.error("Lỗi khi tải reminders:", error);
      }
    };

    const loadStreak = async (): Promise<void> => {
      try {
        const streak = await AsyncStorage.getItem("streakCount");
        const lastLearnedDay = await AsyncStorage.getItem("lastLearned");
        if (!isMounted) return;

        if (streak) setStreakCount(parseInt(streak));
        if (lastLearnedDay) setLastLearned(lastLearnedDay);

        if (lastLearnedDay) {
          const lastDate = new Date(lastLearnedDay);
          const today = new Date();
          const diffTime = Math.abs(today.getTime() - lastDate.getTime());
          const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

          if (diffDays > 1) {
            setStreakCount(0);
            await AsyncStorage.setItem("streakCount", "0");
          }
        }
      } catch (error) {
        if (isMounted) console.error("Lỗi khi tải streak:", error);
      }
    };

    const loadWeeklyProgress = async (): Promise<void> => {
      try {
        const progress = await AsyncStorage.getItem("weeklyProgress");
        if (isMounted && progress) {
          setWeeklyProgress(JSON.parse(progress));
        }
      } catch (error) {
        if (isMounted) console.error("Lỗi khi tải tuần tiến độ:", error);
      }
    };

    void loadReminders().finally(() => {
      if (isMounted) setRemindersLoaded(true);
    });
    void loadStreak();
    void loadWeeklyProgress();
    return () => {
      isMounted = false;
    };
  }, []);

  const saveReminders = async (updatedReminders: Reminder[]): Promise<void> => {
    try {
      const settings = updatedReminders.map(({ id, time, active, days, category }) => ({ id, time, active, days, category }));
      await AsyncStorage.setItem(reminderCacheKey(), JSON.stringify(settings));
      await api.saveReminderSettings(settings as unknown as Array<{ id: string; time: string; active: boolean; days: Record<string, boolean>; category: string }>);
      await AsyncStorage.removeItem(reminderPendingKey());
      setRemindersSynced(true);
    } catch (error) {
      setRemindersSynced(false);
      await AsyncStorage.setItem(reminderPendingKey(), "true");
      console.error("Lỗi khi lưu reminders:", error);
    }
  };

  const updateStreak = async (): Promise<void> => {
    const today = new Date().toISOString().split("T")[0];

    try {
      if (lastLearned !== today) {
        const newStreakCount = streakCount + 1;
        setStreakCount(newStreakCount);
        setLastLearned(today);

        await AsyncStorage.setItem("streakCount", newStreakCount.toString());
        await AsyncStorage.setItem("lastLearned", today);

        const dayOfWeek = new Date().getDay();
        const newWeeklyProgress = [...weeklyProgress];
        newWeeklyProgress[dayOfWeek] += 1;
        setWeeklyProgress(newWeeklyProgress);
        await AsyncStorage.setItem(
          "weeklyProgress",
          JSON.stringify(newWeeklyProgress),
        );
      }
    } catch (error) {
      console.error("Lỗi khi cập nhật streak:", error);
    }
  };

  return {
    reminders,
    remindersLoaded,
    remindersSynced,
    setReminders,
    saveReminders,
    streakCount,
    weeklyProgress,
    updateStreak,
  };
}
