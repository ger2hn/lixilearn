import type { Lesson, Roadmap, RoadmapStep } from "@/services/api";
import {
  buildLocalRoadmapTemplate,
  optimisticallyActivateRoadmap,
  roadmapStepDestination,
  restoreRoadmapStep,
  setRoadmapStepDone,
} from "@/services/roadmap-interactions";

const makeRoadmap = (id: string, status: Roadmap["status"]): Roadmap => ({
  id,
  title: `Plan ${id}`,
  goal: { purpose: "daily", targetLevel: "b1" },
  currentLevel: "a1",
  source: "manual",
  status,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
  steps: [{ id: "step_01", order: 1, title: "Vocabulary", kind: "vocab_topic", ref: "vocab_a_level_1", level: 1, done: false }],
});

describe("roadmap interactions", () => {
  it("optimistically ticks a step and restores its previous state after failure", () => {
    const original = makeRoadmap("one", "active");
    const optimistic = setRoadmapStepDone(original, "step_01", true);
    expect(optimistic.steps[0].done).toBe(true);
    expect(optimistic.steps[0].doneAt).toBeDefined();
    const rolledBack = restoreRoadmapStep(optimistic, original, "step_01");
    expect(rolledBack.steps[0].done).toBe(false);
    expect(rolledBack.steps[0].doneAt).toBeUndefined();
  });

  it("selects one active roadmap and archives the previous one", () => {
    const selected = optimisticallyActivateRoadmap([
      makeRoadmap("one", "active"),
      makeRoadmap("two", "archived"),
    ], "two");
    expect(selected.map(({ id, status }) => [id, status])).toEqual([
      ["one", "archived"],
      ["two", "active"],
    ]);
  });

  it("maps vocabulary, grammar, practice and custom steps to the expected destinations", () => {
    expect(roadmapStepDestination({ id: "step_01", order: 1, title: "Vocab", kind: "vocab_topic", ref: "vocab_b_level_3", level: 3 })).toEqual({
      pathname: "/game",
      params: { skill: "vocabulary", source: "level_path", lessonId: "local_oxford_vocabulary", level: "3", letter: "B", gameType: "multiple_choice" },
    });
    expect(roadmapStepDestination({ id: "step_02", order: 2, title: "Grammar", kind: "grammar_lesson", ref: "present_simple_lesson", level: 1 })).toMatchObject({
      pathname: "/game", params: { skill: "grammar", lessonId: "present_simple_lesson" },
    });
    expect(roadmapStepDestination({ id: "step_03", order: 3, title: "Practice", kind: "practice" })).toBe("/practice/topics");
    expect(roadmapStepDestination({ id: "step_04", order: 4, title: "Custom", kind: "custom" })).toBeNull();
  });

  it("builds a local template with sequential step IDs and valid catalog references", () => {
    const lessons: Lesson[] = [{ id: "present_simple_lesson", skill: "grammar", topic: "tenses", level: 1, title: "Present simple" }];
    const draft = buildLocalRoadmapTemplate({
      source: "manual", currentLevel: "a1", targetLevel: "a2", purpose: "daily",
      vocabTopics: [{ id: "vocab_a_level_1", name: "A words", level: 1 }],
    }, [{ id: "vocab_a_level_1", name: "A words", level: 1 }], lessons);
    expect(draft.steps.map((step) => step.id)).toEqual(["step_01", "step_02", "step_03", "step_04"]);
    expect(draft.steps.every((step) => step.done === false)).toBe(true);
    expect(draft.steps.some((step) => step.ref === "present_simple_lesson")).toBe(true);
  });
});
