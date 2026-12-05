import { randomUUID } from "node:crypto";
import { afterEach, describe, expect, it } from "vitest";
import type { ContentPackage } from "./content";
import { db } from "../firebase";
import { seedContentPackages } from "./seed.service";

const emulatorTest = process.env.RUN_FIRESTORE_INTEGRATION === "true";
let cleanupPackage: ContentPackage | undefined;

function createPackage(): ContentPackage {
  const suffix = randomUUID();
  const topicId = `seed-topic-${suffix}`;
  const lessonId = `seed-lesson-${suffix}`;
  return {
    topic: { id: topicId, skill: "grammar", title: "Seed test topic" },
    lesson: {
      id: lessonId,
      skill: "grammar",
      topic: topicId,
      level: 1,
      title: "Seed test lesson",
      content: "Original seed test content.",
    },
    questions: Array.from({ length: 8 }, (_, index) => ({
      id: `seed-question-${suffix}-${index}`,
      lessonId,
      skill: "grammar",
      gameType: "multiple_choice",
      topic: topicId,
      level: 1,
      prompt: `Select the unique test answer ${index}.`,
      options: [`answer-${index}`, `wrong-${index}`, `other-${index}`],
      answer: `answer-${index}`,
      explanation: `The test answer ${index} is correct.`,
      reviewed: false,
    })),
  };
}

describe.skipIf(!emulatorTest)("content seed (Firestore Emulator)", () => {
  afterEach(async () => {
    if (!cleanupPackage) {
      return;
    }
    const packageToDelete = cleanupPackage;
    cleanupPackage = undefined;
    await Promise.all([
      db.collection("topics").doc(packageToDelete.topic.id).delete(),
      db.collection("lessons").doc(packageToDelete.lesson.id).delete(),
      ...packageToDelete.questions.map((question) =>
        db.collection("questions").doc(question.id).delete(),
      ),
    ]);
  });

  it("can seed the same package repeatedly without duplicating document ids", async () => {
    cleanupPackage = createPackage();
    await seedContentPackages([cleanupPackage]);
    await seedContentPackages([cleanupPackage]);

    const lesson = await db
      .collection("lessons")
      .doc(cleanupPackage.lesson.id)
      .get();
    const questions = await db
      .collection("questions")
      .where("lessonId", "==", cleanupPackage.lesson.id)
      .get();

    expect(lesson.exists).toBe(true);
    expect(questions.size).toBe(8);
  });

  it("preserves reviewed=true when reseeding a question", async () => {
    cleanupPackage = createPackage();
    const questionId = cleanupPackage.questions[0].id;
    await seedContentPackages([cleanupPackage]);
    await db.collection("questions").doc(questionId).update({ reviewed: true });

    await seedContentPackages([cleanupPackage]);

    const question = await db.collection("questions").doc(questionId).get();
    expect(question.data()?.reviewed).toBe(true);
  });
});
