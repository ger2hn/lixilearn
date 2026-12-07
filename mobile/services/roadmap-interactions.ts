import type { Lesson, LearningLevel, Roadmap, RoadmapDraft, RoadmapGenerateInput, RoadmapStep, VocabularyTopicRef } from "@/services/api";
import { LOCAL_VOCABULARY_LESSON_ID } from "@/data/vocabularyQuestions";
import { strings } from "@/constants/strings";

const levels: LearningLevel[] = ["a1", "a2", "b1", "b2", "c1"];
const vocabLevelByEnglishLevel: Record<LearningLevel, 1 | 2 | 3 | 4> = {
  a1: 1, a2: 1, b1: 2, b2: 3, c1: 4,
};

export function setRoadmapStepDone(roadmap: Roadmap, stepId: string, done: boolean): Roadmap {
  const updatedAt = new Date().toISOString();
  return {
    ...roadmap,
    updatedAt,
    steps: roadmap.steps.map((step) => {
      if (step.id !== stepId) return step;
      const { doneAt: _oldDoneAt, ...rest } = step;
      return { ...rest, done, ...(done ? { doneAt: updatedAt } : {}) };
    }),
  };
}

export function restoreRoadmapStep(current: Roadmap, previous: Roadmap, stepId: string): Roadmap {
  const previousStep = previous.steps.find((step) => step.id === stepId);
  if (!previousStep) return current;
  return {
    ...current,
    steps: current.steps.map((step) => step.id === stepId ? previousStep : step),
  };
}

export function optimisticallyActivateRoadmap(roadmaps: readonly Roadmap[], selectedId: string): Roadmap[] {
  return roadmaps.map((roadmap) => ({
    ...roadmap,
    status: roadmap.id === selectedId ? "active" : "archived",
  }));
}

export type RoadmapStepDestination =
  | { pathname: "/game"; params: Record<string, string> }
  | "/practice/topics"
  | null;

export function roadmapStepDestination(step: RoadmapStep): RoadmapStepDestination {
  if (step.kind === "custom") return null;
  if (step.kind === "practice") {
    if (step.ref?.match(/^vocab_([a-z])_level_([1-4])$/)) {
      return roadmapStepDestination({ ...step, kind: "vocab_topic" });
    }
    if (step.ref) return roadmapStepDestination({ ...step, kind: "grammar_lesson" });
    return "/practice/topics";
  }
  if (step.kind === "vocab_topic") {
    const match = step.ref?.match(/^vocab_([a-z])_level_([1-4])$/);
    if (!match) return "/practice/topics";
    return {
      pathname: "/game",
      params: {
        skill: "vocabulary",
        source: "level_path",
        lessonId: LOCAL_VOCABULARY_LESSON_ID,
        level: match[2],
        letter: match[1].toUpperCase(),
        gameType: "multiple_choice",
      },
    };
  }
  if (!step.ref) return "/practice/topics";
  return {
    pathname: "/game",
    params: {
      skill: "grammar",
      source: "level_path",
      lessonId: step.ref,
      level: String(step.level ?? 1),
      gameType: "multiple_choice",
    },
  };
}

export function buildLocalRoadmapTemplate(
  input: RoadmapGenerateInput,
  vocabTopics: readonly VocabularyTopicRef[],
  lessons: readonly Lesson[],
): RoadmapDraft {
  const current = input.currentLevel ?? "a1";
  const startIndex = levels.indexOf(current);
  const endIndex = levels.indexOf(input.targetLevel);
  const path = endIndex < startIndex ? [current] : levels.slice(startIndex, endIndex + 1);
  const steps: RoadmapStep[] = [];
  for (const level of path) {
    const vocabLevel = vocabLevelByEnglishLevel[level];
    const vocabTopic = vocabTopics.find((topic) => topic.level === vocabLevel);
    if (vocabTopic) {
      steps.push({
        id: `step_${String(steps.length + 1).padStart(2, "0")}`,
        order: steps.length + 1,
        title: vocabTopic.name,
        kind: "vocab_topic",
        ref: vocabTopic.id,
        level: vocabTopic.level,
        done: false,
      });
    }
    const lesson = lessons.find((item) => Number(item.level) === vocabLevel) ?? lessons[0];
    if (lesson) {
      steps.push({
        id: `step_${String(steps.length + 1).padStart(2, "0")}`,
        order: steps.length + 1,
        title: lesson.title ?? lesson.topic,
        description: strings.roadmaps.practiceStepDescription,
        kind: "grammar_lesson",
        ref: lesson.id,
        level: vocabLevel,
        done: false,
      });
    }
  }
  if (steps.length === 0) {
    steps.push({ id: "step_01", order: 1, title: strings.roadmaps.emptyTemplateTitle, description: strings.roadmaps.emptyTemplateDescription, kind: "custom", done: false });
  }
  return {
    title: strings.roadmaps.titleForRange(current.toUpperCase(), input.targetLevel.toUpperCase()),
    goal: { purpose: input.purpose, targetLevel: input.targetLevel },
    currentLevel: current,
    source: input.source,
    steps: steps.slice(0, 40),
  };
}
