import { Timestamp } from "firebase-admin/firestore";
import { describe, expect, it } from "vitest";
import { buildAttemptHistoryFields } from "./attempt-features";

describe("buildAttemptHistoryFields", () => {
  it("uses empty historical values for a first-time item", () => {
    const now = new Date("2026-01-03T02:05:00.000Z");
    const result = buildAttemptHistoryFields([], "word_a", undefined, now, -420);

    expect(result).toEqual({
      isFirstSeen: true,
      deltaSeconds: null,
      itemSeenBefore: 0,
      itemCorrectBefore: 0,
      userAttemptsBefore: 0,
      userAccuracyBefore: null,
      srsEaseBefore: null,
      srsIntervalBefore: null,
      overdueSeconds: null,
      hourOfDay: 9,
      dayOfWeek: 6,
    });
  });

  it("computes per-item and per-user history strictly from previous attempts", () => {
    const now = new Date("2026-01-03T02:05:30.000Z");
    const previous = [
      {
        itemId: "question-1",
        correct: true,
        at: Timestamp.fromDate(new Date("2026-01-03T01:00:00.000Z")),
      },
      {
        itemId: "question-2",
        correct: false,
        at: Timestamp.fromDate(new Date("2026-01-03T01:30:00.000Z")),
      },
    ];
    const result = buildAttemptHistoryFields(
      previous,
      "question-1",
      {
        ease: 2.4,
        intervalDays: 3,
        dueAt: Timestamp.fromDate(new Date("2026-01-03T00:00:00.000Z")),
      },
      now,
      -420,
    );

    expect(result).toEqual({
      isFirstSeen: false,
      deltaSeconds: 3930,
      itemSeenBefore: 1,
      itemCorrectBefore: 1,
      userAttemptsBefore: 2,
      userAccuracyBefore: 0.5,
      srsEaseBefore: 2.4,
      srsIntervalBefore: 3,
      overdueSeconds: 7530,
      hourOfDay: 9,
      dayOfWeek: 6,
    });
  });

  it("does not report a negative overdue duration for an item not yet due", () => {
    const now = new Date("2026-01-03T02:05:00.000Z");
    const result = buildAttemptHistoryFields(
      [],
      "word_a",
      {
        ease: 2.5,
        intervalDays: 1,
        dueAt: Timestamp.fromDate(new Date("2026-01-04T02:05:00.000Z")),
      },
      now,
      0,
    );

    expect(result.overdueSeconds).toBe(0);
  });
});
