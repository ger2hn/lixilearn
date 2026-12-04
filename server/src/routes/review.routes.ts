import { Router } from "express";
import { requireAuth } from "../middleware/auth.middleware";
import { getDueReviews, submitReview } from "../services/attempts.service";

export const reviewRouter = Router();

reviewRouter.use(requireAuth);

reviewRouter.get("/due", async (request, response, next) => {
  const rawLimit = request.query.limit;
  const limit = rawLimit === undefined ? 20 : Number(rawLimit);
  if (
    typeof rawLimit !== "undefined" &&
    (typeof rawLimit !== "string" ||
      !Number.isInteger(limit) ||
      limit < 1 ||
      limit > 100)
  ) {
    response.status(400).json({ error: "limit must be an integer from 1 to 100" });
    return;
  }

  try {
    const items = await getDueReviews(request.authUser!.uid, limit);
    response.status(200).json(items);
  } catch (error) {
    next(error);
  }
});

reviewRouter.post("/submit", async (request, response, next) => {
  const body: unknown = request.body;
  if (
    typeof body !== "object" ||
    body === null ||
    !("wordId" in body) ||
    !("quality" in body) ||
    !("responseTimeMs" in body) ||
    !("tzOffsetMinutes" in body) ||
    Object.keys(body).some(
      (key) =>
        !["wordId", "quality", "responseTimeMs", "tzOffsetMinutes"].includes(
          key,
        ),
    ) ||
    typeof body.wordId !== "string" ||
    !/^[a-z0-9_]+$/.test(body.wordId) ||
    typeof body.quality !== "number" ||
    !Number.isInteger(body.quality) ||
    body.quality < 0 ||
    body.quality > 5 ||
    typeof body.responseTimeMs !== "number" ||
    !Number.isInteger(body.responseTimeMs) ||
    body.responseTimeMs < 0 ||
    body.responseTimeMs > 3_600_000 ||
    typeof body.tzOffsetMinutes !== "number" ||
    !Number.isInteger(body.tzOffsetMinutes) ||
    body.tzOffsetMinutes < -840 ||
    body.tzOffsetMinutes > 840
  ) {
    response.status(400).json({ error: "Invalid review submission" });
    return;
  }

  try {
    const result = await submitReview(request.authUser!.uid, {
      wordId: body.wordId,
      quality: body.quality,
      responseTimeMs: body.responseTimeMs,
      tzOffsetMinutes: body.tzOffsetMinutes,
    });
    response.status(201).json(result);
  } catch (error) {
    next(error);
  }
});
