import { Router } from "express";
import { requireAuth } from "../middleware/auth.middleware";
import {
  createSession,
  deleteSession,
  getSession,
  listSessions,
  updateSessionResult,
} from "../services/sessions.service";
import {
  createSessionSchema,
  updateSessionResultSchema,
} from "../services/session-schema";
import { HttpError } from "../errors/http-error";

const MAX_BODY_CHARS = 64_000;
const SESSION_ID_PATTERN = /^[A-Za-z0-9_-]{1,128}$/;

export const sessionsRouter = Router();
sessionsRouter.use(requireAuth);

function parseLimit(value: unknown): number {
  if (value === undefined) return 20;
  if (typeof value !== "string" || !/^\d+$/.test(value)) {
    throw new HttpError(400, "Invalid session limit");
  }
  const limit = Number(value);
  if (limit < 1 || limit > 30) throw new HttpError(400, "Invalid session limit");
  return limit;
}

function parseCursor(value: unknown): string | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== "string" || !SESSION_ID_PATTERN.test(value)) {
    throw new HttpError(400, "Invalid session cursor");
  }
  return value;
}

function parseSessionId(value: string): string {
  if (!SESSION_ID_PATTERN.test(value)) throw new HttpError(400, "Invalid session id");
  return value;
}

sessionsRouter.post("/", async (request, response, next) => {
  if (JSON.stringify(request.body ?? "").length > MAX_BODY_CHARS) {
    response.status(400).json({ error: "Invalid session" });
    return;
  }
  const parsed = createSessionSchema.safeParse(request.body);
  if (!parsed.success) {
    response.status(400).json({ error: "Invalid session" });
    return;
  }
  try {
    response.status(201).json(await createSession(request.authUser!.uid, parsed.data));
  } catch (error) {
    next(error);
  }
});

sessionsRouter.get("/", async (request, response, next) => {
  try {
    response.status(200).json(
      await listSessions(
        request.authUser!.uid,
        parseLimit(request.query.limit),
        parseCursor(request.query.cursor),
      ),
    );
  } catch (error) {
    next(error);
  }
});

sessionsRouter.get("/:sessionId", async (request, response, next) => {
  try {
    response.status(200).json(
      await getSession(request.authUser!.uid, parseSessionId(request.params.sessionId)),
    );
  } catch (error) {
    next(error);
  }
});

sessionsRouter.put("/:sessionId/result", async (request, response, next) => {
  const parsed = updateSessionResultSchema.safeParse(request.body);
  if (!parsed.success) {
    response.status(400).json({ error: "Invalid session result" });
    return;
  }
  try {
    response.status(200).json(
      await updateSessionResult(
        request.authUser!.uid,
        parseSessionId(request.params.sessionId),
        parsed.data,
      ),
    );
  } catch (error) {
    next(error);
  }
});

sessionsRouter.delete("/:sessionId", async (request, response, next) => {
  try {
    await deleteSession(request.authUser!.uid, parseSessionId(request.params.sessionId));
    response.status(204).end();
  } catch (error) {
    next(error);
  }
});
