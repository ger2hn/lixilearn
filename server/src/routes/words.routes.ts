import { Router } from "express";
import { requireAuth } from "../middleware/auth.middleware";
import {
  getWordProgress,
  updateBookmark,
} from "../services/attempts.service";

export const wordsRouter = Router();

wordsRouter.use(requireAuth);

wordsRouter.get("/progress", async (request, response, next) => {
  try {
    const progress = await getWordProgress(request.authUser!.uid);
    response.status(200).json(progress);
  } catch (error) {
    next(error);
  }
});

wordsRouter.put("/:wordId/bookmark", async (request, response, next) => {
  const wordId: unknown = request.params.wordId;
  const body: unknown = request.body;
  if (
    typeof wordId !== "string" ||
    !/^[a-z0-9_]+$/.test(wordId) ||
    typeof body !== "object" ||
    body === null ||
    !("bookmarked" in body) ||
    typeof body.bookmarked !== "boolean" ||
    Object.keys(body).some((key) => key !== "bookmarked")
  ) {
    response.status(400).json({ error: "Invalid bookmark update" });
    return;
  }

  try {
    await updateBookmark(request.authUser!.uid, wordId, body.bookmarked);
    response.status(200).json({ wordId, bookmarked: body.bookmarked });
  } catch (error) {
    next(error);
  }
});
