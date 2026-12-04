import { describe, expect, it } from "vitest";
import { calculateNextSrs } from "./srs";

const reviewedAt = new Date("2026-01-01T12:00:00.000Z");
const initialState = { ease: 2.5, intervalDays: 1, repetitions: 0 };

describe("calculateNextSrs", () => {
  it.each([
    [0, 1.7, 1, 0],
    [1, 1.96, 1, 0],
    [2, 2.18, 1, 0],
    [3, 2.36, 1, 1],
    [4, 2.5, 1, 1],
    [5, 2.6, 1, 1],
  ])(
    "applies SM-2 quality %i",
    (quality, ease, intervalDays, repetitions) => {
      const result = calculateNextSrs(initialState, quality, reviewedAt);

      expect(result.ease).toBeCloseTo(ease, 10);
      expect(result.intervalDays).toBe(intervalDays);
      expect(result.repetitions).toBe(repetitions);
      expect(result.dueAt).toEqual(new Date("2026-01-02T12:00:00.000Z"));
    },
  );

  it("uses the SM-2 six-day second interval and ease for later reviews", () => {
    const result = calculateNextSrs(
      { ease: 2.5, intervalDays: 6, repetitions: 2 },
      4,
      reviewedAt,
    );

    expect(result).toEqual({
      ease: 2.5,
      intervalDays: 15,
      repetitions: 3,
      dueAt: new Date("2026-01-16T12:00:00.000Z"),
    });
  });

  it("uses a six-day interval on the second successful review", () => {
    const result = calculateNextSrs(
      { ease: 2.5, intervalDays: 1, repetitions: 1 },
      4,
      reviewedAt,
    );

    expect(result.intervalDays).toBe(6);
    expect(result.repetitions).toBe(2);
    expect(result.dueAt).toEqual(new Date("2026-01-07T12:00:00.000Z"));
  });

  it("resets repetitions and uses a one-day interval after a failed review", () => {
    const result = calculateNextSrs(
      { ease: 2.5, intervalDays: 15, repetitions: 5 },
      2,
      reviewedAt,
    );

    expect(result.repetitions).toBe(0);
    expect(result.intervalDays).toBe(1);
    expect(result.dueAt).toEqual(new Date("2026-01-02T12:00:00.000Z"));
  });

  it("does not reduce ease below 1.3", () => {
    const result = calculateNextSrs(
      { ease: 1.3, intervalDays: 1, repetitions: 2 },
      0,
      reviewedAt,
    );

    expect(result.ease).toBe(1.3);
  });

  it.each([-1, 6, 2.5])("rejects invalid quality %s", (quality) => {
    expect(() => calculateNextSrs(initialState, quality, reviewedAt)).toThrow(
      RangeError,
    );
  });
});
