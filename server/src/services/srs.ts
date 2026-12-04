export interface SrsState {
  ease: number;
  intervalDays: number;
  repetitions: number;
}

export interface SrsResult extends SrsState {
  dueAt: Date;
}

const MIN_EASE = 1.3;
const DAY_IN_MILLISECONDS = 24 * 60 * 60 * 1000;

export function calculateNextSrs(
  state: SrsState,
  quality: number,
  reviewedAt: Date,
): SrsResult {
  if (!Number.isInteger(quality) || quality < 0 || quality > 5) {
    throw new RangeError("quality must be an integer from 0 to 5");
  }
  if (!Number.isFinite(state.ease) || state.ease < MIN_EASE) {
    throw new RangeError(`ease must be a finite number at least ${MIN_EASE}`);
  }
  if (
    !Number.isInteger(state.intervalDays) ||
    state.intervalDays < 0 ||
    !Number.isInteger(state.repetitions) ||
    state.repetitions < 0
  ) {
    throw new RangeError("intervalDays and repetitions must be non-negative integers");
  }
  if (!Number.isFinite(reviewedAt.getTime())) {
    throw new RangeError("reviewedAt must be a valid date");
  }

  const qualityDistance = 5 - quality;
  const ease = Math.max(
    MIN_EASE,
    state.ease +
      (0.1 - qualityDistance * (0.08 + qualityDistance * 0.02)),
  );
  const successful = quality >= 3;
  const repetitions = successful ? state.repetitions + 1 : 0;
  const intervalDays = successful
    ? state.repetitions === 0
      ? 1
      : state.repetitions === 1
        ? 6
        : Math.round(state.intervalDays * state.ease)
    : 1;
  const dueAt = new Date(
    reviewedAt.getTime() + intervalDays * DAY_IN_MILLISECONDS,
  );

  if (!Number.isFinite(dueAt.getTime())) {
    throw new RangeError("calculated dueAt is outside the supported date range");
  }

  return { ease, intervalDays, repetitions, dueAt };
}
