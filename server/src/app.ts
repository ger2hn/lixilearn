import express from "express";
import { healthRouter } from "./routes/health.routes";
import { meRouter } from "./routes/me.routes";

export const app = express();

app.use(express.json());
app.use("/health", healthRouter);
app.use("/api/me", meRouter);
