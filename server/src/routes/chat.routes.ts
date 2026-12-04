import { rateLimit } from "express-rate-limit";
import { Router } from "express";
import { env } from "../config/env";
import { requireAuth } from "../middleware/auth.middleware";
import { generateChatReply } from "../services/gemini.service";

const MAX_MESSAGE_LENGTH = 4_000;

export const chatRouter = Router();

chatRouter.use(requireAuth);
chatRouter.post(
  "/",
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 20,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (_request, response) => {
      response
        .status(429)
        .json({ error: "Too many chat requests. Please try again later." });
    },
  }),
  async (request, response, next) => {
    const body: unknown = request.body;
    if (
      typeof body !== "object" ||
      body === null ||
      !("message" in body) ||
      typeof body.message !== "string" ||
      body.message.trim().length === 0 ||
      body.message.length > MAX_MESSAGE_LENGTH ||
      Object.keys(body).some((key) => key !== "message")
    ) {
      response.status(400).json({
        error: `message must contain 1 to ${MAX_MESSAGE_LENGTH} characters`,
      });
      return;
    }

    try {
      const reply = await generateChatReply(
        body.message.trim(),
        env.geminiApiKey,
      );
      response.status(200).json({ reply });
    } catch (error) {
      next(error);
    }
  },
);
