import { Router } from "express";
import { requireAuth } from "../middleware/auth.middleware";
import { HttpError } from "../errors/http-error";
import { placementAnswersSchema } from "../services/placement-schema";
import { getPlacement, listPlacements, startPlacement, submitPlacement } from "../services/placement.service";

const PLACEMENT_ID_PATTERN = /^[A-Za-z0-9_-]{1,128}$/;
const MAX_BODY_CHARS = 16_000;

export const placementRouter = Router();
placementRouter.use(requireAuth);

placementRouter.get("/", async (request, response, next) => {
  const rawLimit = request.query.limit;
  const limit = rawLimit === undefined ? 20 : Number(rawLimit);
  const cursor = request.query.cursor;
  if (!Number.isInteger(limit) || limit < 1 || limit > 20 || (rawLimit !== undefined && typeof rawLimit !== "string") || (cursor !== undefined && (typeof cursor !== "string" || !PLACEMENT_ID_PATTERN.test(cursor)))) {
    response.status(400).json({ error: "Invalid placement page request", code: "PLACEMENT_INVALID_CURSOR" });
    return;
  }
  try {
    response.status(200).json(await listPlacements(request.authUser!.uid, limit, typeof cursor === "string" ? cursor : undefined));
  } catch (error) { next(error); }
});

placementRouter.post("/start", async (request, response, next) => {
  const body: unknown = request.body ?? {};
  if (typeof body !== "object" || body === null || Array.isArray(body) || Object.keys(body).length > 0) {
    response.status(400).json({ error: "Invalid placement start request" });
    return;
  }
  try {
    response.status(201).json(await startPlacement(request.authUser!.uid));
  } catch (error) {
    next(error);
  }
});

placementRouter.post("/:placementId/submit", async (request, response, next) => {
  if (!PLACEMENT_ID_PATTERN.test(request.params.placementId)) {
    next(new HttpError(400, "Invalid placement ID"));
    return;
  }
  if (JSON.stringify(request.body ?? "").length > MAX_BODY_CHARS) {
    response.status(400).json({ error: "Invalid placement answers" });
    return;
  }
  const parsed = placementAnswersSchema.safeParse(request.body);
  if (!parsed.success) {
    response.status(400).json({ error: "Invalid placement answers" });
    return;
  }
  try {
    response.status(200).json(await submitPlacement(
      request.authUser!.uid,
      request.params.placementId,
      parsed.data.answers,
    ));
  } catch (error) {
    next(error);
  }
});

placementRouter.get("/:placementId", async (request, response, next) => {
  if (!PLACEMENT_ID_PATTERN.test(request.params.placementId)) {
    next(new HttpError(400, "Invalid placement ID"));
    return;
  }
  try {
    response.status(200).json(await getPlacement(request.authUser!.uid, request.params.placementId));
  } catch (error) { next(error); }
});
