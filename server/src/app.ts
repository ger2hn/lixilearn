import express from "express";
import cors from "cors";
import { HttpError } from "./errors/http-error";
import { attemptsRouter } from "./routes/attempts.routes";
import { chatRouter } from "./routes/chat.routes";
import { contentRouter } from "./routes/content.routes";
import { healthRouter } from "./routes/health.routes";
import { historyRouter } from "./routes/history.routes";
import { meRouter } from "./routes/me.routes";
import { practiceRouter } from "./routes/practice.routes";
import { recommendRouter } from "./routes/recommend.routes";
import { reviewRouter } from "./routes/review.routes";
import { sessionsRouter } from "./routes/sessions.routes";
import { placementRouter } from "./routes/placement.routes";
import { roadmapDraftRouter, roadmapsRouter } from "./routes/roadmaps.routes";
import { wordsRouter } from "./routes/words.routes";
import { userDataRouter } from "./routes/user-data.routes";
import { env } from "./config/env";

export const app = express();

if (process.env.NODE_ENV !== "production") {
  app.use(
    cors({
      origin: (origin, callback) =>
        callback(null, Boolean(origin && ["http://localhost:8081", ...env.webOrigins].includes(origin))),
    }),
  );
}
app.use(express.json());
app.use("/health", healthRouter);
app.use("/api/review", reviewRouter);
app.use("/api/attempts", attemptsRouter);
app.use("/api/me", meRouter);
app.use("/api/words", wordsRouter);
app.use("/api", contentRouter);
app.use("/api/chat", chatRouter);
app.use("/api/recommend", recommendRouter);
app.use("/api/practice", practiceRouter);
app.use("/api/history", historyRouter);
app.use("/api/sessions", sessionsRouter);
app.use("/api/placement", placementRouter);
app.use("/api/roadmaps", roadmapsRouter);
app.use("/api/roadmap", roadmapDraftRouter);
app.use("/api", userDataRouter);
app.use(
  (
    error: unknown,
    _request: express.Request,
    response: express.Response,
    _next: express.NextFunction,
  ) => {
    console.error(error);
    const statusCode = error instanceof HttpError ? error.statusCode : 500;
    if (error instanceof HttpError && error.retryAfterSeconds !== undefined) {
      response.setHeader("Retry-After", error.retryAfterSeconds);
    }
    response.status(statusCode).json({
      error:
        error instanceof HttpError
          ? error.message
          : "Internal server error",
      ...(error instanceof HttpError && error.code ? { code: error.code } : {}),
      ...(error instanceof HttpError && error.retryAfterSeconds !== undefined
        ? { retryAfterSeconds: error.retryAfterSeconds }
        : {}),
    });
  },
);
