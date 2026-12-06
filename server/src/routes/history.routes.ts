import { Router } from "express";
import { HttpError } from "../errors/http-error";
import { requireAuth } from "../middleware/auth.middleware";
import { getAttemptHistory } from "../services/history.service";

export const historyRouter = Router();

historyRouter.use(requireAuth);

function parseLimit(value: unknown): number {
  if (value === undefined) {
    return 20;
  }
  if (typeof value !== "string" || !/^\d+$/.test(value)) {
    throw new HttpError(400, "Invalid history limit");
  }
  const limit = Number(value);
  if (limit < 1 || limit > 50) {
    throw new HttpError(400, "Invalid history limit");
  }
  return limit;
}

function parseCursor(value: unknown): string | undefined {
  if (value === undefined) {
    return undefined;
  }
  if (typeof value !== "string" || !/^[A-Za-z0-9_-]{1,128}$/.test(value)) {
    throw new HttpError(400, "Invalid history cursor");
  }
  return value;
}

historyRouter.get("/", async (request, response, next) => {
  try {
    const result = await getAttemptHistory(
      request.authUser!.uid,
      parseLimit(request.query.limit),
      parseCursor(request.query.cursor),
    );
    response.setHeader("Deprecation", "true");
    response.status(200).json(result);
  } catch (error) {
    next(error);
  }
});
