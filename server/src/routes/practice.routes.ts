import { Router } from "express";
import { requireAuth } from "../middleware/auth.middleware";
import { generatePracticeSet } from "../services/practice.service";
import { consumePracticeRateLimit } from "../services/practice-rate-limit";
import { practiceGenerateSchema } from "../services/practice-schema";
import { getPracticeProgress } from "../services/practice-progress";
import { db } from "../firebase";
import { FieldValue } from "firebase-admin/firestore";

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

practiceRouter.get("/sets/:setId", async (request, response, next) => {
  try {
    const doc = await db.collection("users").doc(request.authUser!.uid).collection("practiceSets").doc(request.params.setId).get();
    if (!doc.exists) { response.status(404).json({ error: "Practice set not found" }); return; }
    response.json(doc.data());
  } catch (error) { next(error); }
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
    const ref = db.collection("users").doc(request.authUser!.uid).collection("practiceSets").doc();
    await ref.set({ ...result, createdAt: FieldValue.serverTimestamp() });
    response.status(200).json({ ...result, practiceSetId: ref.id });
  } catch (error) {
    next(error);
  }
});
