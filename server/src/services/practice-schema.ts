import { z } from "zod";

export const practiceGameTypes = [
  "multiple_choice",
  "fill_blank",
  "arrange_sentence",
  "reading",
] as const;

export const practiceGenerateSchema = z
  .object({
    source: z.enum(["saved", "weak", "mixed", "topic"]),
    savedItems: z
      .array(
        z
          .object({
            kind: z.enum(["tense", "sentence"]),
            id: z.string().regex(/^[a-z0-9_]{1,64}$/),
          })
          .strict(),
      )
      .max(20)
      .optional(),
    lessonId: z.string().regex(/^[a-z0-9_]{1,64}$/).optional(),
    level: z.number().int().min(1).max(4).optional(),
    count: z.number().int().min(1).max(10),
    gameTypes: z.array(z.enum(practiceGameTypes)).min(1).max(4),
  })
  .strict()
  .superRefine((value, context) => {
    if (new Set(value.gameTypes).size !== value.gameTypes.length) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: "gameTypes must be unique",
      });
    }
    if (value.source === "topic" && !value.lessonId) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: "lessonId is required when source is topic",
      });
    }
    if (
      value.source === "saved" &&
      (!value.savedItems || value.savedItems.length === 0)
    ) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: "savedItems is required when source is saved",
      });
    }
    if (value.level !== undefined && value.source !== "topic") {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: "level is available only for a selected topic",
      });
    }
  });

export type PracticeGenerateInput = z.infer<typeof practiceGenerateSchema>;
