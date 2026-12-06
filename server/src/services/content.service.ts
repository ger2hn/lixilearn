import type { Query } from "firebase-admin/firestore";
import { db } from "../firebase";

export interface LessonFilters {
  skill?: string;
  topic?: string;
  level?: string;
}

function parseLevel(level: string): string | number {
  const numericLevel = Number(level);
  return level.trim() !== "" && Number.isFinite(numericLevel)
    ? numericLevel
    : level;
}

export async function getLessons(
  filters: LessonFilters,
): Promise<Record<string, unknown>[]> {
  let query: Query = db.collection("lessons");
  if (filters.skill) {
    query = query.where("skill", "==", filters.skill);
  }
  if (filters.topic) {
    query = query.where("topic", "==", filters.topic);
  }
  if (filters.level) {
    query = query.where("level", "==", parseLevel(filters.level));
  }

  const snapshot = await query.get();
  return snapshot.docs.map((document) => ({
    ...document.data(),
    id: document.id,
  }));
}

export async function getQuestionsForLesson(
  lessonId: string,
): Promise<Record<string, unknown>[]> {
  const snapshot = await db
    .collection("questions")
    .where("lessonId", "==", lessonId)
    .get();
  return snapshot.docs.map((document) => {
    const {
      promptVi,
      explanationVi,
      sentenceVi,
      ...question
    } = document.data();
    return {
      ...question,
      ...(typeof promptVi === "string" ? { promptVi } : {}),
      ...(typeof explanationVi === "string" ? { explanationVi } : {}),
      ...(typeof sentenceVi === "string" ? { sentenceVi } : {}),
      id: document.id,
    };
  });
}
