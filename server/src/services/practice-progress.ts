import { db } from "../firebase";

export const LEVEL_UNLOCK_THRESHOLD = 0.8;
const MAX_LEVEL = 4;

export interface PracticeProgressSession {
  source: string;
  lessonId?: string;
  topic?: string;
  level?: number | string;
  correctCount: number;
  total: number;
}

export interface TopicPracticeProgress {
  topicId: string;
  levelsCompleted: number[];
  bestScorePerLevel: Record<number, number>;
  nextLevelAvailable: number | null;
}

export function summarizePracticeProgress(
  sessions: readonly PracticeProgressSession[],
): TopicPracticeProgress[] {
  const grouped = new Map<string, Map<number, number>>();
  for (const session of sessions) {
    const topicId = session.source === "vocab"
      ? "local_oxford_vocabulary"
      : session.lessonId ?? session.topic;
    const level = typeof session.level === "number"
      ? session.level
      : Number(session.level);
    if (!topicId || !Number.isInteger(level) || level < 1 || level > MAX_LEVEL || session.total < 1) {
      continue;
    }
    const score = Math.max(0, Math.min(1, session.correctCount / session.total));
    const bestByLevel = grouped.get(topicId) ?? new Map<number, number>();
    bestByLevel.set(level, Math.max(bestByLevel.get(level) ?? 0, score));
    grouped.set(topicId, bestByLevel);
  }

  return [...grouped.entries()].map(([topicId, bestByLevel]) => {
    const levelsCompleted = [...bestByLevel.entries()]
      .filter(([, score]) => score >= LEVEL_UNLOCK_THRESHOLD)
      .map(([level]) => level)
      .sort((left, right) => left - right);
    let nextLevelAvailable: number | null = 1;
    while (
      nextLevelAvailable !== null &&
      levelsCompleted.includes(nextLevelAvailable) &&
      nextLevelAvailable < MAX_LEVEL
    ) {
      nextLevelAvailable += 1;
    }
    if (nextLevelAvailable === MAX_LEVEL && levelsCompleted.includes(MAX_LEVEL)) {
      nextLevelAvailable = null;
    }
    return {
      topicId,
      levelsCompleted,
      bestScorePerLevel: Object.fromEntries(bestByLevel),
      nextLevelAvailable,
    };
  }).sort((left, right) => left.topicId.localeCompare(right.topicId));
}

export async function getPracticeProgress(uid: string): Promise<TopicPracticeProgress[]> {
  const snapshot = await db.collection("users").doc(uid).collection("sessions").get();
  return summarizePracticeProgress(snapshot.docs.map((document) => {
    const data = document.data();
    return {
      source: String(data.source ?? ""),
      ...(typeof data.lessonId === "string" ? { lessonId: data.lessonId } : {}),
      ...(typeof data.topic === "string" ? { topic: data.topic } : {}),
      ...(typeof data.level === "number" || typeof data.level === "string" ? { level: data.level } : {}),
      correctCount: typeof data.correctCount === "number" ? data.correctCount : 0,
      total: typeof data.total === "number" ? data.total : 0,
    };
  }));
}
