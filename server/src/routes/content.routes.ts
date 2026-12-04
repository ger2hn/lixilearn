import { Router } from "express";
import { requireAuth } from "../middleware/auth.middleware";
import {
  getLessons,
  getQuestionsForLesson,
} from "../services/content.service";

function queryValue(value: unknown): string | undefined | null {
  if (value === undefined) {
    return undefined;
  }
  if (typeof value !== "string") {
    return null;
  }
  if (value.length > 100) {
    return null;
  }
  return value.trim() || undefined;
}

export const contentRouter = Router();

contentRouter.use(requireAuth);

contentRouter.get("/lessons", async (request, response, next) => {
  const skill = queryValue(request.query.skill);
  const topic = queryValue(request.query.topic);
  const level = queryValue(request.query.level);
  if (skill === null || topic === null || level === null) {
    response.status(400).json({ error: "Invalid lesson filters" });
    return;
  }

  try {
    const lessons = await getLessons({ skill, topic, level });
    response.status(200).json(lessons);
  } catch (error) {
    next(error);
  }
});

contentRouter.get("/questions", async (request, response, next) => {
  const lessonId = queryValue(request.query.lessonId);
  if (!lessonId) {
    response.status(400).json({ error: "lessonId is required" });
    return;
  }

  try {
    const questions = await getQuestionsForLesson(lessonId);
    response.status(200).json(questions);
  } catch (error) {
    next(error);
  }
});
