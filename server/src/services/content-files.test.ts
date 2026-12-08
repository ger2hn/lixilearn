import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import type { ContentPackage } from "./content";
import { loadContentPackages } from "./content-files";

function grammarPackage(index: number): ContentPackage {
  const topicId = `grammar_topic_${index}`;
  const lessonId = `grammar_lesson_${index}`;
  return {
    topic: { id: topicId, skill: "grammar", title: `Topic ${index}` },
    lesson: {
      id: lessonId,
      skill: "grammar",
      topic: topicId,
      level: 1,
      title: `Lesson ${index}`,
      content: "Original lesson content.",
    },
    questions: Array.from({ length: 8 }, (_, questionIndex) => ({
      id: `question_${index}_${questionIndex}`,
      lessonId,
      skill: "grammar",
      gameType: "multiple_choice",
      topic: topicId,
      level: 1,
      prompt: `Prompt ${index}-${questionIndex}`,
      options: [`answer_${questionIndex}`, "wrong", "other"],
      answer: `answer_${questionIndex}`,
      explanation: "Explanation.",
      reviewed: false,
    })),
  };
}

describe("loadContentPackages", () => {
  it("reads only direct JSON files from content/grammar, excluding placement and nested files", async () => {
    const contentDirectory = await mkdtemp(path.join(os.tmpdir(), "lixilearn-content-"));
    try {
      const grammarDirectory = path.join(contentDirectory, "grammar");
      await mkdir(path.join(grammarDirectory, "nested"), { recursive: true });
      await mkdir(path.join(contentDirectory, "placement"));
      for (let index = 0; index < 13; index += 1) {
        await writeFile(
          path.join(grammarDirectory, `lesson_${index}.json`),
          JSON.stringify(grammarPackage(index)),
        );
      }
      await writeFile(
        path.join(contentDirectory, "placement", "a1.json"),
        JSON.stringify({ level: "a1", questions: [] }),
      );
      await writeFile(
        path.join(grammarDirectory, "nested", "ignored.json"),
        JSON.stringify({ not: "a grammar package" }),
      );

      const packages = await loadContentPackages(grammarDirectory);
      expect(packages).toHaveLength(13);
      expect(packages.every((item) => item.lesson.skill === "grammar")).toBe(true);
    } finally {
      await rm(contentDirectory, { recursive: true, force: true });
    }
  });

  it("names a malformed grammar JSON file in the validation error", async () => {
    const contentDirectory = await mkdtemp(path.join(os.tmpdir(), "lixilearn-content-"));
    try {
      const grammarDirectory = path.join(contentDirectory, "grammar");
      await mkdir(grammarDirectory);
      await writeFile(
        path.join(grammarDirectory, "broken_simple_past.json"),
        JSON.stringify({ topic: null, lesson: null, questions: [] }),
      );

      await expect(loadContentPackages(grammarDirectory)).rejects.toThrow(
        /broken_simple_past\.json.*Content package 0 must include topic and lesson objects/,
      );
    } finally {
      await rm(contentDirectory, { recursive: true, force: true });
    }
  });
});
