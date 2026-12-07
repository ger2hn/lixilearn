import { rateLimit } from "express-rate-limit";
import { Router } from "express";
import { env } from "../config/env";
import { requireAuth } from "../middleware/auth.middleware";
import { generateChatReply } from "../services/gemini.service";
import { roadmapLevels, roadmapVocabularyTopicSchema, type RoadmapGenerateInput } from "../services/roadmap-schema";
import { onboardingPurposeValues } from "../services/me-schema";
import { roadmapGenerateSchema } from "../services/roadmap-schema";
import { generateRoadmapDraft } from "../services/roadmaps.service";
import { z } from "zod";

const MAX_MESSAGE_LENGTH = 4_000;
const chatRequestSchema = z.object({
  message: z.string().trim().min(1).max(MAX_MESSAGE_LENGTH),
  intent: z.literal("roadmap").optional(),
  currentLevel: z.enum(roadmapLevels).optional(),
  targetLevel: z.enum(["a2", "b1", "b2", "c1"]).optional(),
  purpose: z.enum(onboardingPurposeValues).optional(),
  vocabTopics: z.array(roadmapVocabularyTopicSchema).max(200).optional(),
  userNote: z.string().trim().max(500).optional(),
}).strict().superRefine((value, context) => {
  const hasRoadmapInput = value.currentLevel !== undefined || value.targetLevel !== undefined ||
    value.purpose !== undefined || value.vocabTopics !== undefined || value.userNote !== undefined;
  if (value.intent !== "roadmap" && hasRoadmapInput) {
    context.addIssue({ code: z.ZodIssueCode.custom, message: "Roadmap fields require intent roadmap" });
  }
  if (value.intent === "roadmap" &&
      (!value.targetLevel || !value.purpose || !value.vocabTopics)) {
    context.addIssue({ code: z.ZodIssueCode.custom, message: "Roadmap intent requires targetLevel, purpose, and vocabTopics" });
  }
});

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
    const parsed = chatRequestSchema.safeParse(request.body);
    if (!parsed.success) {
      response.status(400).json({
        error: `message must contain 1 to ${MAX_MESSAGE_LENGTH} characters`,
      });
      return;
    }

    try {
      if (parsed.data.intent === "roadmap") {
        const roadmapInput = roadmapGenerateSchema.parse({
          source: "chat",
          currentLevel: parsed.data.currentLevel,
          targetLevel: parsed.data.targetLevel,
          purpose: parsed.data.purpose,
          vocabTopics: parsed.data.vocabTopics,
          userNote: parsed.data.userNote,
        }) satisfies RoadmapGenerateInput;
        const roadmapDraft = await generateRoadmapDraft(roadmapInput);
        response.status(200).json({
          reply: "Mình đã chuẩn bị bản nháp lộ trình tiếng Anh cho bạn.",
          roadmapDraft,
        });
        return;
      }
      const message: string = parsed.data.message;
      const reply = await generateChatReply(message, env.geminiApiKey);
      response.status(200).json({ reply });
    } catch (error) {
      next(error);
    }
  },
);
