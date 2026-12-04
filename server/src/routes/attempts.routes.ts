import { Router } from "express";
import { requireAuth } from "../middleware/auth.middleware";
import { submitAttempt } from "../services/attempts.service";

const GAME_TYPES = ["multiple_choice", "fill_blank", "arrange_sentence"];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isItemType(value: unknown): value is "question" | "word" {
  return value === "question" || value === "word";
}

export const attemptsRouter = Router();

attemptsRouter.use(requireAuth);

attemptsRouter.post("/", async (request, response, next) => {
  const body: unknown = request.body;
  if (
    !isRecord(body) ||
    !("skill" in body) ||
    !("gameType" in body) ||
    !("itemType" in body) ||
    !("itemId" in body) ||
    !("correct" in body) ||
    !("responseTimeMs" in body) ||
    !("tzOffsetMinutes" in body) ||
    Object.keys(body).some(
      (key) =>
        ![
          "skill",
          "gameType",
          "itemType",
          "itemId",
          "correct",
          "responseTimeMs",
          "tzOffsetMinutes",
          "topic",
          "level",
        ].includes(key),
    ) ||
    typeof body.skill !== "string" ||
    body.skill.trim().length === 0 ||
    body.skill.length > 40 ||
    typeof body.gameType !== "string" ||
    !GAME_TYPES.includes(body.gameType) ||
    !isItemType(body.itemType) ||
    typeof body.itemId !== "string" ||
    (body.itemType === "word"
      ? !/^[a-z0-9_]+$/.test(body.itemId)
      : !/^[A-Za-z0-9_-]+$/.test(body.itemId)) ||
    typeof body.correct !== "boolean" ||
    typeof body.responseTimeMs !== "number" ||
    !Number.isInteger(body.responseTimeMs) ||
    body.responseTimeMs < 0 ||
    body.responseTimeMs > 3_600_000 ||
    typeof body.tzOffsetMinutes !== "number" ||
    !Number.isInteger(body.tzOffsetMinutes) ||
    body.tzOffsetMinutes < -840 ||
    body.tzOffsetMinutes > 840 ||
    (body.topic !== undefined &&
      (typeof body.topic !== "string" ||
        body.topic.trim().length === 0 ||
        body.topic.length > 100)) ||
    (body.level !== undefined &&
      !(
        (typeof body.level === "string" &&
          body.level.trim().length > 0 &&
          body.level.length <= 100) ||
        (typeof body.level === "number" && Number.isFinite(body.level))
      ))
  ) {
    response.status(400).json({ error: "Invalid attempt submission" });
    return;
  }

  try {
    const result = await submitAttempt(request.authUser!.uid, {
      skill: body.skill.trim(),
      gameType: body.gameType,
      itemType: body.itemType,
      itemId: body.itemId,
      correct: body.correct,
      responseTimeMs: body.responseTimeMs,
      tzOffsetMinutes: body.tzOffsetMinutes,
      ...(typeof body.topic === "string"
        ? { topic: body.topic.trim() }
        : {}),
      ...(typeof body.level === "string" || typeof body.level === "number"
        ? { level: body.level }
        : {}),
    });
    response.status(201).json(result);
  } catch (error) {
    next(error);
  }
});
