import { z } from "zod";
import { onboardingPurposeValues } from "./me-schema";

export const roadmapLevels = ["a1", "a2", "b1", "b2", "c1"] as const;
export const roadmapSourceValues = ["placement", "chat", "manual"] as const;
export const roadmapStepKinds = ["vocab_topic", "grammar_lesson", "practice", "custom"] as const;

const idSchema = z.string().regex(/^[a-z0-9_]{1,80}$/);
export const roadmapVocabularyTopicSchema = z.object({
  id: idSchema,
  name: z.string().trim().min(1).max(120),
  level: z.number().int().min(1).max(4).optional(),
}).strict();

export const roadmapGenerateSchema = z.object({
  source: z.enum(roadmapSourceValues),
  currentLevel: z.enum(roadmapLevels).optional(),
  targetLevel: z.enum(["a2", "b1", "b2", "c1"]),
  purpose: z.enum(onboardingPurposeValues),
  vocabTopics: z.array(roadmapVocabularyTopicSchema).max(200),
  userNote: z.string().trim().max(500).optional(),
}).strict().superRefine((value, context) => {
  if (new Set(value.vocabTopics.map((topic) => topic.id)).size !== value.vocabTopics.length) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ["vocabTopics"], message: "Topic IDs must be unique" });
  }
});

export const roadmapStepDraftSchema = z.object({
  title: z.string().trim().min(1).max(120),
  description: z.string().trim().max(500).optional(),
  kind: z.enum(roadmapStepKinds),
  ref: idSchema.optional(),
  level: z.number().int().min(1).max(4).optional(),
}).strict();

export const roadmapDraftModelSchema = z.object({
  title: z.string().trim().min(1).max(100),
  steps: z.array(roadmapStepDraftSchema).min(1).max(40),
}).strict();

export const roadmapStepSchema = z.object({
  id: idSchema,
  order: z.number().int().min(1).max(40),
  title: z.string().trim().min(1).max(120),
  description: z.string().trim().max(500).optional(),
  kind: z.enum(roadmapStepKinds),
  ref: idSchema.optional(),
  level: z.number().int().min(1).max(4).optional(),
  done: z.boolean().optional(),
  doneAt: z.string().datetime().optional(),
}).strict();

export const createRoadmapSchema = z.object({
  title: z.string().trim().min(1).max(100),
  goal: z.object({
    purpose: z.enum(onboardingPurposeValues),
    targetLevel: z.enum(["a2", "b1", "b2", "c1"]),
  }).strict(),
  currentLevel: z.enum(roadmapLevels),
  source: z.enum(roadmapSourceValues),
  status: z.enum(["active", "archived"]).optional(),
  steps: z.array(roadmapStepSchema).min(1).max(40),
}).strict().superRefine((value, context) => {
  const ids = value.steps.map((step) => step.id);
  const orders = value.steps.map((step) => step.order);
  if (new Set(ids).size !== ids.length || new Set(orders).size !== orders.length) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ["steps"], message: "Step IDs and orders must be unique" });
  }
});

export const updateRoadmapSchema = z.object({
  title: z.string().trim().min(1).max(100).optional(),
  status: z.enum(["active", "archived"]).optional(),
}).strict().refine((value) => value.title !== undefined || value.status !== undefined);

export const updateRoadmapStepSchema = z.object({ done: z.boolean() }).strict();

export type RoadmapGenerateInput = z.infer<typeof roadmapGenerateSchema>;
export type CreateRoadmapInput = z.infer<typeof createRoadmapSchema>;
export type RoadmapStep = z.infer<typeof roadmapStepSchema>;
export type RoadmapLevel = (typeof roadmapLevels)[number];
