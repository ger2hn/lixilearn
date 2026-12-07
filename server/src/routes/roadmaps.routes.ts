import { Router } from "express";
import { requireAuth } from "../middleware/auth.middleware";
import { HttpError } from "../errors/http-error";
import {
  createRoadmapSchema,
  roadmapGenerateSchema,
  updateRoadmapSchema,
  updateRoadmapStepSchema,
} from "../services/roadmap-schema";
import {
  createRoadmap,
  deleteRoadmap,
  generateRoadmapDraft,
  getRoadmap,
  listRoadmaps,
  updateRoadmap,
  updateRoadmapStep,
} from "../services/roadmaps.service";

const MAX_BODY_CHARS = 48_000;
const ID_PATTERN = /^[A-Za-z0-9_-]{1,128}$/;
export const roadmapDraftRouter = Router();
roadmapDraftRouter.use(requireAuth);
export const roadmapsRouter = Router();
roadmapsRouter.use(requireAuth);

function bodyTooLarge(body: unknown): boolean {
  return JSON.stringify(body ?? "").length > MAX_BODY_CHARS;
}

roadmapDraftRouter.post("/generate", async (request, response, next) => {
  if (bodyTooLarge(request.body)) {
    response.status(400).json({ error: "Invalid roadmap request" });
    return;
  }
  const parsed = roadmapGenerateSchema.safeParse(request.body);
  if (!parsed.success) {
    response.status(400).json({ error: "Invalid roadmap request" });
    return;
  }
  try {
    response.status(200).json(await generateRoadmapDraft(parsed.data));
  } catch (error) {
    next(error);
  }
});

roadmapsRouter.post("/", async (request, response, next) => {
  if (bodyTooLarge(request.body)) {
    response.status(400).json({ error: "Invalid roadmap" });
    return;
  }
  const parsed = createRoadmapSchema.safeParse(request.body);
  if (!parsed.success) {
    response.status(400).json({ error: "Invalid roadmap" });
    return;
  }
  try {
    response.status(201).json(await createRoadmap(request.authUser!.uid, parsed.data));
  } catch (error) {
    next(error);
  }
});

roadmapsRouter.get("/", async (request, response, next) => {
  try {
    response.status(200).json(await listRoadmaps(request.authUser!.uid));
  } catch (error) {
    next(error);
  }
});

roadmapsRouter.get("/:roadmapId", async (request, response, next) => {
  if (!ID_PATTERN.test(request.params.roadmapId)) {
    next(new HttpError(400, "Invalid roadmap ID"));
    return;
  }
  try {
    response.status(200).json(await getRoadmap(request.authUser!.uid, request.params.roadmapId));
  } catch (error) {
    next(error);
  }
});

roadmapsRouter.put("/:roadmapId/steps/:stepId", async (request, response, next) => {
  if (!ID_PATTERN.test(request.params.roadmapId) || !ID_PATTERN.test(request.params.stepId)) {
    next(new HttpError(400, "Invalid roadmap step ID"));
    return;
  }
  const parsed = updateRoadmapStepSchema.safeParse(request.body);
  if (!parsed.success) {
    response.status(400).json({ error: "Invalid roadmap step update" });
    return;
  }
  try {
    response.status(200).json(await updateRoadmapStep(
      request.authUser!.uid,
      request.params.roadmapId,
      request.params.stepId,
      parsed.data.done,
    ));
  } catch (error) {
    next(error);
  }
});

roadmapsRouter.put("/:roadmapId", async (request, response, next) => {
  if (!ID_PATTERN.test(request.params.roadmapId)) {
    next(new HttpError(400, "Invalid roadmap ID"));
    return;
  }
  const parsed = updateRoadmapSchema.safeParse(request.body);
  if (!parsed.success) {
    response.status(400).json({ error: "Invalid roadmap update" });
    return;
  }
  try {
    response.status(200).json(await updateRoadmap(request.authUser!.uid, request.params.roadmapId, parsed.data));
  } catch (error) {
    next(error);
  }
});

roadmapsRouter.delete("/:roadmapId", async (request, response, next) => {
  if (!ID_PATTERN.test(request.params.roadmapId)) {
    next(new HttpError(400, "Invalid roadmap ID"));
    return;
  }
  try {
    await deleteRoadmap(request.authUser!.uid, request.params.roadmapId);
    response.status(204).end();
  } catch (error) {
    next(error);
  }
});
