import { Router } from "express";
import { requireAuth } from "../middleware/auth.middleware";
import { getDueReviews } from "../services/attempts.service";

export const recommendRouter = Router();

recommendRouter.get("/", requireAuth, async (request, response, next) => {
  try {
    const due = await getDueReviews(request.authUser!.uid, 20);
    response.status(200).json(
      due.map(({ wordId, ...progress }) => ({
        itemId: wordId,
        ...progress,
        probability: null,
      })),
    );
  } catch (error) {
    next(error);
  }
});
