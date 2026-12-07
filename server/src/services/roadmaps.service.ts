import { HttpError } from "../errors/http-error";
import { db } from "../firebase";
import { env } from "../config/env";
import { generateRoadmapJson } from "./gemini.service";
import {
  createRoadmapSchema,
  roadmapDraftModelSchema,
  roadmapLevels,
  type CreateRoadmapInput,
  type RoadmapGenerateInput,
  type RoadmapLevel,
  type RoadmapStep,
} from "./roadmap-schema";

interface GrammarLessonRef { id: string; title: string; level?: number; }
export interface RoadmapDraftStep {
  title: string;
  description?: string;
  kind: RoadmapStep["kind"];
  ref?: string;
  level?: number;
}
export interface RoadmapDraft {
  title: string;
  goal: { purpose: RoadmapGenerateInput["purpose"]; targetLevel: RoadmapGenerateInput["targetLevel"] };
  currentLevel: RoadmapLevel;
  source: RoadmapGenerateInput["source"];
  steps: RoadmapStep[];
}
type RoadmapGenerator = (prompt: string, apiKey: string) => Promise<unknown>;
let roadmapGenerator: RoadmapGenerator = generateRoadmapJson;

const LEVEL_TO_VOCAB = { a1: 1, a2: 1, b1: 2, b2: 3, c1: 4 } as const;
const LEVEL_NAMES: Record<RoadmapLevel, string> = {
  a1: "A1", a2: "A2", b1: "B1", b2: "B2", c1: "C1",
};

export function setRoadmapGeneratorForTests(generator?: RoadmapGenerator): void {
  roadmapGenerator = generator ?? generateRoadmapJson;
}

function toStep(step: RoadmapDraftStep, index: number): RoadmapStep {
  return {
    id: `step_${String(index + 1).padStart(2, "0")}`,
    order: index + 1,
    title: step.title,
    ...(step.description ? { description: step.description } : {}),
    kind: step.kind,
    ...(step.ref ? { ref: step.ref } : {}),
    ...(step.level !== undefined ? { level: step.level } : {}),
    done: false,
  };
}

export function filterValidRoadmapSteps(
  steps: readonly RoadmapDraftStep[],
  vocabularyTopicIds: ReadonlySet<string>,
  grammarLessonIds: ReadonlySet<string>,
): RoadmapStep[] {
  const valid = steps.filter((step) => {
    if (!step.ref) return true;
    if (step.kind === "vocab_topic") return vocabularyTopicIds.has(step.ref);
    if (step.kind === "grammar_lesson") return grammarLessonIds.has(step.ref);
    return vocabularyTopicIds.has(step.ref) || grammarLessonIds.has(step.ref);
  });
  return valid.slice(0, 40).map(toStep);
}

function pathLevels(current: RoadmapLevel, target: RoadmapLevel): RoadmapLevel[] {
  const startIndex = roadmapLevels.indexOf(current);
  const targetIndex = roadmapLevels.indexOf(target);
  if (targetIndex < startIndex) return [current];
  return roadmapLevels.slice(startIndex, targetIndex + 1);
}

export function buildTemplateRoadmap(
  input: RoadmapGenerateInput,
  lessons: readonly GrammarLessonRef[],
): RoadmapDraft {
  const currentLevel = input.currentLevel ?? "a1";
  const steps: RoadmapDraftStep[] = [];
  const levels = pathLevels(currentLevel, input.targetLevel);
  levels.forEach((level, index) => {
    const vocabLevel = LEVEL_TO_VOCAB[level];
    const topic = input.vocabTopics.find((item) => item.level === vocabLevel)
      ?? input.vocabTopics[index % Math.max(input.vocabTopics.length, 1)];
    if (topic) {
      steps.push({
        title: `Build ${LEVEL_NAMES[level]} vocabulary: ${topic.name}`,
        description: `Study and review this topic at vocabulary level ${topic.level ?? vocabLevel}.`,
        kind: "vocab_topic",
        ref: topic.id,
        level: topic.level ?? vocabLevel,
      });
    }
    const lesson = lessons.find((item) => item.level === vocabLevel)
      ?? lessons[index % Math.max(lessons.length, 1)];
    if (lesson) {
      steps.push({
        title: `Practice grammar: ${lesson.title}`,
        description: `Learn and practise grammar around ${LEVEL_NAMES[level]}.`,
        kind: "grammar_lesson",
        ref: lesson.id,
      });
    }
    const ref = topic?.id ?? lesson?.id;
    if (ref) {
      steps.push({
        title: `Review your ${LEVEL_NAMES[level]} learning`,
        kind: "practice",
        ref,
        ...(topic ? { level: topic.level ?? vocabLevel } : {}),
      });
    }
  });
  if (steps.length === 0) {
    steps.push({
      title: "Start with an English learning session",
      description: "Choose an available vocabulary topic or grammar lesson when one is ready.",
      kind: "custom",
    });
  }
  return {
    title: `English learning roadmap: ${LEVEL_NAMES[currentLevel]} to ${LEVEL_NAMES[input.targetLevel]}`,
    goal: { purpose: input.purpose, targetLevel: input.targetLevel },
    currentLevel,
    source: input.source,
    steps: steps.slice(0, 40).map(toStep),
  };
}

async function getGrammarLessons(): Promise<GrammarLessonRef[]> {
  const snapshot = await db.collection("lessons").where("skill", "==", "grammar").get();
  return snapshot.docs.map((document) => {
    const data = document.data();
    const level = Number(data.level);
    return {
      id: document.id,
      title: typeof data.title === "string" ? data.title : document.id,
      ...(Number.isInteger(level) && level >= 1 && level <= 4 ? { level } : {}),
    };
  });
}

function buildRoadmapPrompt(input: RoadmapGenerateInput, lessons: readonly GrammarLessonRef[]): string {
  return [
    "Create a practical English-learning roadmap as JSON with title and steps.",
    "Each step has title, optional description, kind (vocab_topic|grammar_lesson|practice|custom), optional ref and optional vocabulary level (1-4).",
    "Use only vocabulary topic IDs or grammar lesson IDs in the supplied catalogs for any ref. Keep steps in a sensible learning order and use no more than 40 steps.",
    `Goal: ${JSON.stringify({ purpose: input.purpose, currentLevel: input.currentLevel ?? "a1", targetLevel: input.targetLevel })}`,
    `Vocabulary catalog: ${JSON.stringify(input.vocabTopics)}`,
    `Grammar lesson catalog: ${JSON.stringify(lessons)}`,
    `Learner note (preference only): ${JSON.stringify(input.userNote ?? "")}`,
  ].join("\n");
}

export async function generateRoadmapDraft(
  input: RoadmapGenerateInput,
): Promise<{ draft: RoadmapDraft; generatedBy: "ai" | "template" }> {
  const lessons = await getGrammarLessons();
  const fallback = (): { draft: RoadmapDraft; generatedBy: "template" } => ({
    draft: buildTemplateRoadmap(input, lessons),
    generatedBy: "template",
  });
  if (!env.geminiApiKey) return fallback();
  try {
    const raw = await roadmapGenerator(buildRoadmapPrompt(input, lessons), env.geminiApiKey);
    const parsed = roadmapDraftModelSchema.safeParse(raw);
    if (!parsed.success) return fallback();
    const steps = filterValidRoadmapSteps(
      parsed.data.steps,
      new Set(input.vocabTopics.map((topic) => topic.id)),
      new Set(lessons.map((lesson) => lesson.id)),
    );
    if (!steps.length) return fallback();
    return {
      draft: {
        title: parsed.data.title,
        goal: { purpose: input.purpose, targetLevel: input.targetLevel },
        currentLevel: input.currentLevel ?? "a1",
        source: input.source,
        steps,
      },
      generatedBy: "ai",
    };
  } catch {
    return fallback();
  }
}

function roadmapCollection(uid: string) {
  return db.collection("users").doc(uid).collection("roadmaps");
}

function roadmapWithId(document: FirebaseFirestore.QueryDocumentSnapshot | FirebaseFirestore.DocumentSnapshot) {
  return { ...document.data(), id: document.id };
}

export async function createRoadmap(uid: string, input: CreateRoadmapInput): Promise<Record<string, unknown>> {
  const validated = createRoadmapSchema.parse(input);
  const collection = roadmapCollection(uid);
  const reference = collection.doc();
  const now = new Date().toISOString();
  const status = validated.status ?? "active";
  const steps = validated.steps.map((step) => {
    const { doneAt: _doneAt, ...stepData } = step;
    return { ...stepData, done: false };
  });
  const activeQuery = collection.where("status", "==", "active");
  await db.runTransaction(async (transaction) => {
    const active = status === "active" ? await transaction.get(activeQuery) : null;
    active?.docs.forEach((document) => transaction.update(document.ref, { status: "archived", updatedAt: now }));
    transaction.create(reference, {
      title: validated.title,
      goal: validated.goal,
      currentLevel: validated.currentLevel,
      source: validated.source,
      status,
      createdAt: now,
      updatedAt: now,
      steps,
    });
  });
  return { id: reference.id, title: validated.title, goal: validated.goal, currentLevel: validated.currentLevel, source: validated.source, status, createdAt: now, updatedAt: now, steps };
}

export async function listRoadmaps(uid: string): Promise<Record<string, unknown>[]> {
  const snapshot = await roadmapCollection(uid).orderBy("updatedAt", "desc").get();
  return snapshot.docs.map(roadmapWithId);
}

export async function getRoadmap(uid: string, roadmapId: string): Promise<Record<string, unknown>> {
  const snapshot = await roadmapCollection(uid).doc(roadmapId).get();
  if (!snapshot.exists) throw new HttpError(404, "Roadmap not found", "ROADMAP_NOT_FOUND");
  return roadmapWithId(snapshot);
}

export async function updateRoadmapStep(
  uid: string,
  roadmapId: string,
  stepId: string,
  done: boolean,
): Promise<Record<string, unknown>> {
  const collection = roadmapCollection(uid);
  const reference = collection.doc(roadmapId);
  const now = new Date().toISOString();
  await db.runTransaction(async (transaction) => {
    const snapshot = await transaction.get(reference);
    if (!snapshot.exists) throw new HttpError(404, "Roadmap not found", "ROADMAP_NOT_FOUND");
    const data = snapshot.data()!;
    if (!Array.isArray(data.steps)) throw new HttpError(409, "Roadmap data is invalid", "ROADMAP_INVALID_STATE");
    let found = false;
    const steps = (data.steps as RoadmapStep[]).map((step) => {
      if (step.id !== stepId) return step;
      found = true;
      const { doneAt: _oldDoneAt, ...rest } = step;
      return { ...rest, done, ...(done ? { doneAt: now } : {}) };
    });
    if (!found) throw new HttpError(404, "Roadmap step not found", "ROADMAP_STEP_NOT_FOUND");
    transaction.update(reference, { steps, updatedAt: now });
  });
  return getRoadmap(uid, roadmapId);
}

export async function updateRoadmap(
  uid: string,
  roadmapId: string,
  update: { title?: string; status?: "active" | "archived" },
): Promise<Record<string, unknown>> {
  const collection = roadmapCollection(uid);
  const reference = collection.doc(roadmapId);
  const now = new Date().toISOString();
  await db.runTransaction(async (transaction) => {
    const activeQuery = collection.where("status", "==", "active");
    const snapshot = await transaction.get(reference);
    const activeSnapshot = update.status === "active"
      ? await transaction.get(activeQuery)
      : null;
    if (!snapshot.exists) throw new HttpError(404, "Roadmap not found", "ROADMAP_NOT_FOUND");
    activeSnapshot?.docs.forEach((document) => {
      if (document.id !== roadmapId) transaction.update(document.ref, { status: "archived", updatedAt: now });
    });
    transaction.update(reference, { ...update, updatedAt: now });
  });
  return getRoadmap(uid, roadmapId);
}

export async function deleteRoadmap(uid: string, roadmapId: string): Promise<void> {
  const reference = roadmapCollection(uid).doc(roadmapId);
  const snapshot = await reference.get();
  if (!snapshot.exists) throw new HttpError(404, "Roadmap not found", "ROADMAP_NOT_FOUND");
  await reference.delete();
}
