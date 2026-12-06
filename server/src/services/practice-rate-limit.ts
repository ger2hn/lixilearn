import { HttpError } from "../errors/http-error";

const WINDOW_MS = 60 * 1000;
const MAX_REQUESTS = 6;
const buckets = new Map<string, number[]>();

export function consumePracticeRateLimit(uid: string, now = Date.now()): void {
  const recent = (buckets.get(uid) ?? []).filter(
    (stamp) => now - stamp < WINDOW_MS,
  );
  if (recent.length >= MAX_REQUESTS) {
    buckets.set(uid, recent);
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((recent[0] + WINDOW_MS - now) / 1000),
    );
    throw new HttpError(
      429,
      "Too many practice generation requests. Please try again later.",
      "PRACTICE_RATE_LIMITED",
      retryAfterSeconds,
    );
  }
  recent.push(now);
  buckets.set(uid, recent);
}

export function resetPracticeRateLimits(): void {
  buckets.clear();
}
