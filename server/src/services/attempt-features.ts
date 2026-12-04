import { Timestamp } from "firebase-admin/firestore";

export interface PreviousAttempt {
  itemId: string;
  correct: boolean;
  at: Timestamp | Date | null;
}

export interface PreviousSrsState {
  ease: number;
  intervalDays: number;
  dueAt: Timestamp | Date | null;
}

export interface AttemptHistoryFields {
  isFirstSeen: boolean;
  deltaSeconds: number | null;
  itemSeenBefore: number;
  itemCorrectBefore: number;
  userAttemptsBefore: number;
  userAccuracyBefore: number | null;
  srsEaseBefore: number | null;
  srsIntervalBefore: number | null;
  overdueSeconds: number | null;
  hourOfDay: number;
  dayOfWeek: number;
}

function dateMilliseconds(value: Timestamp | Date | null): number | null {
  if (value instanceof Date) {
    return value.getTime();
  }
  return value instanceof Timestamp ? value.toMillis() : null;
}

export function buildAttemptHistoryFields(
  previousAttempts: readonly PreviousAttempt[],
  itemId: string,
  previousSrs: PreviousSrsState | undefined,
  at: Date,
  tzOffsetMinutes: number,
): AttemptHistoryFields {
  const itemAttempts = previousAttempts.filter(
    (attempt) => attempt.itemId === itemId,
  );
  const correctBefore = previousAttempts.filter(
    (attempt) => attempt.correct,
  ).length;
  const itemCorrectBefore = itemAttempts.filter(
    (attempt) => attempt.correct,
  ).length;
  const previousTimes = itemAttempts
    .map((attempt) => dateMilliseconds(attempt.at))
    .filter((time): time is number => time !== null && Number.isFinite(time));
  const lastSeenAt = previousTimes.length > 0 ? Math.max(...previousTimes) : null;
  const dueAt = previousSrs ? dateMilliseconds(previousSrs.dueAt) : null;
  const localTime = new Date(at.getTime() - tzOffsetMinutes * 60 * 1000);

  return {
    isFirstSeen: itemAttempts.length === 0,
    deltaSeconds:
      lastSeenAt === null
        ? null
        : Math.max(0, (at.getTime() - lastSeenAt) / 1000),
    itemSeenBefore: itemAttempts.length,
    itemCorrectBefore,
    userAttemptsBefore: previousAttempts.length,
    userAccuracyBefore:
      previousAttempts.length === 0
        ? null
        : correctBefore / previousAttempts.length,
    srsEaseBefore: previousSrs?.ease ?? null,
    srsIntervalBefore: previousSrs?.intervalDays ?? null,
    overdueSeconds:
      dueAt === null
        ? null
        : Math.max(0, (at.getTime() - dueAt) / 1000),
    hourOfDay: localTime.getUTCHours(),
    dayOfWeek: localTime.getUTCDay(),
  };
}
