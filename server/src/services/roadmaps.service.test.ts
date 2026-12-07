import { describe, expect, it } from "vitest";
import { buildTemplateRoadmap, filterValidRoadmapSteps } from "./roadmaps.service";
import type { RoadmapGenerateInput } from "./roadmap-schema";

describe("roadmap generation helpers", () => {
  it("drops steps with references outside the supplied topic and real lesson catalogs", () => {
    const steps = filterValidRoadmapSteps([
      { title: "Vocabulary", kind: "vocab_topic", ref: "travel" },
      { title: "Grammar", kind: "grammar_lesson", ref: "present_simple" },
      { title: "Unknown", kind: "grammar_lesson", ref: "missing_lesson" },
      { title: "Custom note", kind: "custom" },
    ], new Set(["travel"]), new Set(["present_simple"]));

    expect(steps).toHaveLength(3);
    expect(steps.map((step) => step.ref)).toEqual(["travel", "present_simple", undefined]);
    expect(steps.map((step) => step.order)).toEqual([1, 2, 3]);
  });

  it("builds a template through the requested level using only supplied references", () => {
    const input: RoadmapGenerateInput = {
      source: "manual",
      currentLevel: "a1",
      targetLevel: "a2",
      purpose: "workplace",
      vocabTopics: [{ id: "work", name: "Work", level: 1 }],
    };
    const draft = buildTemplateRoadmap(input, [
      { id: "present_simple", title: "Present Simple", level: 1 },
    ]);

    expect(draft.goal).toEqual({ purpose: "workplace", targetLevel: "a2" });
    expect(draft.steps.length).toBeGreaterThan(0);
    expect(draft.steps.every((step) => !step.ref || ["work", "present_simple"].includes(step.ref))).toBe(true);
  });
});
