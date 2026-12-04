import { describe, expect, it } from "vitest";
import { validateContentPackages } from "./content";
import { generateGrammarPackages } from "./grammar-content";

describe("generateGrammarPackages", () => {
  it("generates eight original, reviewed=false questions for every source tense", () => {
    const packages = generateGrammarPackages();
    expect(() => validateContentPackages(packages)).not.toThrow();

    expect(packages).toHaveLength(13);
    for (const contentPackage of packages) {
      expect(contentPackage.lesson.skill).toBe("grammar");
      expect(contentPackage.questions).toHaveLength(8);
      expect(contentPackage.questions.every((question) => !question.reviewed)).toBe(
        true,
      );
      expect(
        contentPackage.questions.every(
          (question) =>
            question.lessonId === contentPackage.lesson.id &&
            question.topic === contentPackage.lesson.topic,
        ),
      ).toBe(true);
    }
    expect(
      packages.some((contentPackage) => contentPackage.lesson.id === "near_future"),
    ).toBe(true);
  });

  it("produces the same IDs and content on every run", () => {
    expect(generateGrammarPackages()).toEqual(generateGrammarPackages());
  });
});
