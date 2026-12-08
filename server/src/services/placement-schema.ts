import { z } from "zod";

export const placementLevels = ["a1", "a2", "b1", "b2", "c1"] as const;
export type PlacementLevel = (typeof placementLevels)[number];

export const placementAnswersSchema = z.object({
  answers: z.array(z.object({
    questionId: z.string().regex(/^pb_(a1|a2|b1|b2|c1)_\d{2}$/),
    choice: z.string().trim().min(1).max(500),
  }).strict()).min(15).max(20),
}).strict().superRefine(({ answers }, context) => {
  if (new Set(answers.map((answer) => answer.questionId)).size !== answers.length) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["answers"],
      message: "Answers must have unique question IDs",
    });
  }
});

export type PlacementAnswerInput = z.infer<typeof placementAnswersSchema>["answers"][number];
