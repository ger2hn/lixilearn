import { Router } from "express";
import { requireAuth } from "../middleware/auth.middleware";
import { generatePracticeSet } from "../services/practice.service";
import { consumePracticeRateLimit } from "../services/practice-rate-limit";
import { practiceGenerateSchema } from "../services/practice-schema";
import { getPracticeProgress } from "../services/practice-progress";

const MAX_BODY_CHARS = 16_000;

export const practiceRouter = Router();

practiceRouter.use(requireAuth);

practiceRouter.get("/progress", async (request, response, next) => {
  try {
    response.status(200).json(await getPracticeProgress(request.authUser!.uid));
  } catch (error) {
    next(error);
  }
});

practiceRouter.post("/generate", async (request, response, next) => {
  if (JSON.stringify(request.body ?? "").length > MAX_BODY_CHARS) {
    response.status(400).json({ error: "Invalid practice request" });
    return;
  }
  const parsed = practiceGenerateSchema.safeParse(request.body);
  if (!parsed.success) {
    response.status(400).json({ error: "Invalid practice request" });
    return;
  }

  try {
    consumePracticeRateLimit(request.authUser!.uid);
    const result = await generatePracticeSet(request.authUser!.uid, parsed.data);
    response.status(200).json(result);
  } catch (error) {
    next(error);
  }
});
