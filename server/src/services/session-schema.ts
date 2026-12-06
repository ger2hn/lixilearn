import { z } from "zod";

const sessionId = z.string().regex(/^[A-Za-z0-9_-]{1,128}$/);
const levelSchema = z.union([
  z.string().trim().min(1).max(100),
  z.number().finite(),
]);

export const sessionQuestionSchema = z
  .object({
    questionId: sessionId.optional(),
    wordId: z.string().regex(/^[a-z0-9_]{1,128}$/).optional(),
    itemType: z.enum(["word", "question"]),
    gameType: z.enum(["multiple_choice", "fill_blank", "arrange_sentence"]),
    prompt: z.string().trim().min(1).max(500),
    options: z.array(z.string().max(200)).max(16),
    correctAnswer: z.string().max(500),
    explanation: z.string().max(2_000),
    explanationVi: z.string().max(2_000).optional(),
    passage: z.string().max(2_000).optional(),
    userAnswer: z.string().max(500),
    correct: z.boolean(),
  })
  .strict()
  .superRefine((question, context) => {
    if (question.itemType === "word" && (!question.wordId || question.questionId)) {
      context.addIssue({ code: z.ZodIssueCode.custom, message: "Invalid word identity" });
    }
    if (question.itemType === "question" && (!question.questionId || question.wordId)) {
      context.addIssue({ code: z.ZodIssueCode.custom, message: "Invalid question identity" });
    }
  });

export const createSessionSchema = z
  .object({
    sessionId: sessionId.optional(),
    source: z.enum(["vocab", "grammar", "ai"]),
    mode: z.enum(["practice", "ai"]),
    gameTypes: z
      .array(z.enum(["multiple_choice", "fill_blank", "arrange_sentence"]))
      .min(1)
      .max(3),
    topic: z.string().trim().min(1).max(100).optional(),
    lessonId: z.string().regex(/^[A-Za-z0-9_-]{1,128}$/).optional(),
    level: levelSchema.optional(),
    title: z.string().trim().min(1).max(120),
    questions: z.array(sessionQuestionSchema).min(1).max(20),
  })
  .strict()
  .superRefine((session, context) => {
    if (new Set(session.gameTypes).size !== session.gameTypes.length) {
      context.addIssue({ code: z.ZodIssueCode.custom, message: "Duplicate game type" });
    }
    if (session.source === "ai" && session.mode !== "ai") {
      context.addIssue({ code: z.ZodIssueCode.custom, message: "AI sessions require AI mode" });
    }
    if (session.source !== "ai" && session.mode !== "practice") {
      context.addIssue({ code: z.ZodIssueCode.custom, message: "Practice sessions require practice mode" });
    }
  });

export const updateSessionResultSchema = z
  .object({
    answers: z
      .array(
        z
          .object({
            itemId: sessionId,
            userAnswer: z.string().max(500),
            correct: z.boolean(),
          })
          .strict(),
      )
      .min(1)
      .max(20),
  })
  .strict();

export type CreateSessionInput = z.infer<typeof createSessionSchema>;
export type SessionQuestion = z.infer<typeof sessionQuestionSchema>;
export type UpdateSessionResultInput = z.infer<typeof updateSessionResultSchema>;
