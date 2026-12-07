import { HttpError } from "../errors/http-error";

const WINDOW_MS = 60 * 60 * 1000;
const MAX_STARTS = 3;
const startsByUid = new Map<string, number[]>();

export function consumePlacementStart(uid: string, now = Date.now()): void {
  const recent = (startsByUid.get(uid) ?? []).filter((stamp) => now - stamp < WINDOW_MS);
  if (recent.length >= MAX_STARTS) {
    const retryAfterSeconds = Math.max(1, Math.ceil((recent[0] + WINDOW_MS - now) / 1000));
    startsByUid.set(uid, recent);
    throw new HttpError(429, "Placement limit reached", "PLACEMENT_RATE_LIMITED", retryAfterSeconds);
  }
  recent.push(now);
  startsByUid.set(uid, recent);
}

export function resetPlacementRateLimits(): void {
  startsByUid.clear();
}
