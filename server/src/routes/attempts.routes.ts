import { Router } from "express";
import { requireAuth } from "../middleware/auth.middleware";
import { submitAttempt } from "../services/attempts.service";

const GAME_TYPES = ["multiple_choice", "fill_blank", "arrange_sentence"];

export const attemptsRouter = Router();

attemptsRouter.use(requireAuth);

attemptsRouter.post("/", async (request, response, next) => {
  const body: unknown = request.body;
  if (
    typeof body !== "object" ||
    body === null ||
    !("skill" in body) ||
    !("gameType" in body) ||
    !("itemId" in body) ||
    !("correct" in body) ||
    !("responseTimeMs" in body) ||
    !("tzOffsetMinutes" in body) ||
    Object.keys(body).some(
      (key) =>
        ![
          "skill",
          "gameType",
          "itemId",
          "correct",
          "responseTimeMs",
          "tzOffsetMinutes",
        ].includes(key),
    ) ||
    typeof body.skill !== "string" ||
    body.skill.trim().length === 0 ||
    body.skill.length > 40 ||
    typeof body.gameType !== "string" ||
    !GAME_TYPES.includes(body.gameType) ||
    typeof body.itemId !== "string" ||
    !/^[A-Za-z0-9_-]+$/.test(body.itemId) ||
    typeof body.correct !== "boolean" ||
    typeof body.responseTimeMs !== "number" ||
    !Number.isInteger(body.responseTimeMs) ||
    body.responseTimeMs < 0 ||
    body.responseTimeMs > 3_600_000 ||
    typeof body.tzOffsetMinutes !== "number" ||
    !Number.isInteger(body.tzOffsetMinutes) ||
    body.tzOffsetMinutes < -840 ||
    body.tzOffsetMinutes > 840
  ) {
    response.status(400).json({ error: "Invalid attempt submission" });
    return;
  }

  try {
    const result = await submitAttempt(request.authUser!.uid, {
      skill: body.skill.trim(),
      gameType: body.gameType,
      itemId: body.itemId,
      correct: body.correct,
      responseTimeMs: body.responseTimeMs,
      tzOffsetMinutes: body.tzOffsetMinutes,
    });
    response.status(201).json(result);
  } catch (error) {
    next(error);
  }
});
