import { useEffect, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import type { Reminder } from "./types";

export function useTimerData() {
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [remindersLoaded, setRemindersLoaded] = useState(false);
  const [streakCount, setStreakCount] = useState(0);
  const [lastLearned, setLastLearned] = useState<string | null>(null);
  const [weeklyProgress, setWeeklyProgress] = useState<number[]>([
    0, 0, 0, 0, 0, 0, 0,
  ]);

  useEffect(() => {
    let isMounted = true;

    const loadReminders = async (): Promise<void> => {
      try {
        const savedReminders = await AsyncStorage.getItem("englishReminders");
        if (isMounted && savedReminders) {
          setReminders(JSON.parse(savedReminders));
        }
      } catch (error) {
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
      await AsyncStorage.setItem(
        "englishReminders",
        JSON.stringify(updatedReminders),
      );
    } catch (error) {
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
    setReminders,
    saveReminders,
    streakCount,
    weeklyProgress,
    updateStreak,
  };
}
