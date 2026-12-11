import { useCallback, useEffect, useRef, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { onAuthStateChanged } from "firebase/auth";
import type { Reminder } from "./types";
import { api, isMockMode, type StudyStreak } from "@/services/api";
import { getFirebaseAuth } from "@/services/firebase";

const reminderCacheKey = (uid: string): string => `englishReminders:${uid}`;
const reminderPendingKey = (uid: string): string => `${reminderCacheKey(uid)}:pending`;
const clearLegacyStreakKeys = async (): Promise<void> => {
  const marker = "@timer_legacy_streak_removed_v1";
  if (await AsyncStorage.getItem(marker)) return;
  await AsyncStorage.multiRemove(["englishReminders", "streakCount", "lastLearned", "weeklyProgress"]);
  await AsyncStorage.setItem(marker, "true");
};
const emptyStreak: StudyStreak = { today: "", completedToday: false, currentStreak: 0, longestStreak: 0, week: [], completedDates: [] };

export function useTimerData() {
  const [uid, setUid] = useState<string | null>(() => isMockMode ? "mock-user" : getFirebaseAuth().currentUser?.uid ?? null);
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [remindersLoaded, setRemindersLoaded] = useState(false);
  const [remindersSynced, setRemindersSynced] = useState(true);
  const [streak, setStreak] = useState<StudyStreak>(emptyStreak);
  const [streakLoading, setStreakLoading] = useState(true);
  const [completionPending, setCompletionPending] = useState(false);
  const [streakError, setStreakError] = useState<"load" | "complete" | null>(null);
  const streakRequestId = useRef(0);
  const weeklyProgress = streak.week.map(({ done }) => done ? 5 : 0);

  useEffect(() => {
    if (isMockMode) return;
    return onAuthStateChanged(getFirebaseAuth(), (user) => setUid(user?.uid ?? null));
  }, []);

  const loadStreak = useCallback(async (): Promise<void> => {
    const requestId = ++streakRequestId.current;
    if (!uid) { setStreak(emptyStreak); setStreakLoading(false); return; }
    setStreakLoading(true);
    setStreakError(null);
    try {
      const result = await api.getStudyStreak(new Date().getTimezoneOffset());
      if (streakRequestId.current === requestId) setStreak(result);
    } catch (error) {
      if (streakRequestId.current === requestId) setStreakError("load");
      console.error("Không thể tải chuỗi ngày học.", error);
    } finally { if (streakRequestId.current === requestId) setStreakLoading(false); }
  }, [uid]);

  useEffect(() => {
    let isMounted = true;
    setReminders([]);
    setRemindersLoaded(false);
    setRemindersSynced(true);
    setStreak(emptyStreak);
    streakRequestId.current += 1;
    setStreakLoading(true);
    if (!uid) { setRemindersLoaded(true); setStreakLoading(false); return () => { isMounted = false; }; }

    const loadReminders = async (): Promise<void> => {
      const key = reminderCacheKey(uid);
      try {
        const remote = await api.getReminderSettings();
        const cached = await AsyncStorage.getItem(key);
        const pending = await AsyncStorage.getItem(reminderPendingKey(uid));
        if (pending === "true" && cached) {
          const queued = JSON.parse(cached) as Reminder[];
          await api.saveReminderSettings(queued.map(({ id, time, active, days, category }) => ({ id, time, active, days, category })) as unknown as Parameters<typeof api.saveReminderSettings>[0]);
          await AsyncStorage.removeItem(reminderPendingKey(uid));
          if (isMounted) setReminders(queued);
        } else {
          if (isMounted) {
            const localById = new Map((cached ? JSON.parse(cached) as Reminder[] : []).map((item) => [item.id, item.notificationId]));
            setReminders((remote.reminders as unknown as Reminder[]).map((item) => ({ ...item, notificationId: localById.get(item.id) })));
          }
          await AsyncStorage.setItem(key, JSON.stringify(remote.reminders));
        }
        if (isMounted) setRemindersSynced(true);
      } catch (error) {
        if (isMounted) setRemindersSynced(false);
        const cached = await AsyncStorage.getItem(key);
        if (isMounted && cached) setReminders(JSON.parse(cached) as Reminder[]);
        if (isMounted) console.error("Lỗi khi tải reminders:", error);
      } finally { if (isMounted) setRemindersLoaded(true); }
    };

    // Xóa một lần các khóa cũ không gắn UID; không chuyển dữ liệu sang tài khoản nào.
    void clearLegacyStreakKeys();
    void loadReminders();
    void loadStreak().finally(() => { if (isMounted) setStreakLoading(false); });
    return () => { isMounted = false; };
  }, [uid, loadStreak]);

  const saveReminders = async (updatedReminders: Reminder[]): Promise<void> => {
    if (!uid) return;
    const key = reminderCacheKey(uid);
    try {
      const settings = updatedReminders.map(({ id, time, active, days, category }) => ({ id, time, active, days, category }));
      await AsyncStorage.setItem(key, JSON.stringify(updatedReminders));
      await api.saveReminderSettings(settings as unknown as Parameters<typeof api.saveReminderSettings>[0]);
      await AsyncStorage.removeItem(reminderPendingKey(uid));
      setRemindersSynced(true);
    } catch (error) {
      setRemindersSynced(false);
      await AsyncStorage.setItem(reminderPendingKey(uid), "true");
      console.error("Lỗi khi lưu reminders:", error);
    }
  };

  const completeStudyDay = async (): Promise<void> => {
    if (!uid || streak.completedToday) return;
    const requestUid = uid;
    setStreakError(null);
    const tzOffsetMinutes = new Date().getTimezoneOffset();
    const localDate = new Date(Date.now() - tzOffsetMinutes * 60_000).toISOString().slice(0, 10);
    setCompletionPending(true);
    try {
      const result = await api.completeStudyDay(localDate, tzOffsetMinutes);
      if (requestUid === (isMockMode ? "mock-user" : getFirebaseAuth().currentUser?.uid ?? null)) setStreak(result);
    } catch (error) {
      setStreakError("complete");
      console.error("Không thể hoàn thành ngày học.", error);
      throw error;
    } finally {
      setCompletionPending(false);
    }
  };

  const retryStreak = async (): Promise<void> => {
    if (streakError === "complete") await completeStudyDay();
    else await loadStreak();
  };

  return { reminders, remindersLoaded, remindersSynced, setReminders, saveReminders, streakCount: streak.currentStreak, completedToday: streak.completedToday, weeklyProgress, streakLoading, completionPending, streakError, retryStreak, completeStudyDay };
}
