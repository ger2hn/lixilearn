import express from "express";
import { attemptsRouter } from "./routes/attempts.routes";
import { healthRouter } from "./routes/health.routes";
import { meRouter } from "./routes/me.routes";
import { reviewRouter } from "./routes/review.routes";
import { wordsRouter } from "./routes/words.routes";

export const app = express();

app.use(express.json());
app.use("/health", healthRouter);
app.use("/api/review", reviewRouter);
app.use("/api/attempts", attemptsRouter);
app.use("/api/me", meRouter);
app.use("/api/words", wordsRouter);
app.use(
  (
    error: unknown,
    _request: express.Request,
    response: express.Response,
    _next: express.NextFunction,
  ) => {
    console.error(error);
    response.status(500).json({ error: "Internal server error" });
  },
);
