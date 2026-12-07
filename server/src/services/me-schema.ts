import { z } from "zod";

export const onboardingPurposeValues = ["daily", "workplace", "study_abroad", "exam", "travel", "other"] as const;

export const onboardingSchema = z.object({
  completed: z.boolean(),
  purpose: z.enum(onboardingPurposeValues),
  purposeNote: z.string().trim().max(300).optional(),
  targetLevel: z.enum(["a2", "b1", "b2", "c1"]),
  dailyMinutes: z.number().int().min(5).max(480).optional(),
  placementStatus: z.enum(["none", "skipped", "done"]),
  currentLevel: z.enum(["a1", "a2", "b1", "b2", "c1"]).optional(),
}).strict().superRefine((value, context) => {
  if (value.completed && value.placementStatus === "none") {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["placementStatus"],
      message: "Completed onboarding must have skipped or completed placement",
    });
  }
  if (value.placementStatus === "done" && !value.currentLevel) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["currentLevel"],
      message: "A completed placement must include the estimated level",
    });
  }
});

export type OnboardingInput = z.infer<typeof onboardingSchema>;
