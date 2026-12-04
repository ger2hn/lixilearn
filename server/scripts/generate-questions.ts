import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { generateGrammarPackages } from "../src/services/grammar-content";
import { validateContentPackages } from "../src/services/content";

async function main(): Promise<void> {
  const outputDirectory = path.resolve(__dirname, "../content/grammar");
  const packages = generateGrammarPackages();
  validateContentPackages(packages);
  await mkdir(outputDirectory, { recursive: true });

  for (const contentPackage of packages) {
    const file = path.join(outputDirectory, `${contentPackage.lesson.id}.json`);
    await writeFile(file, `${JSON.stringify(contentPackage, null, 2)}\n`, "utf8");
  }

  const generatedQuestions = packages.reduce(
    (total, contentPackage) => total + contentPackage.questions.length,
    0,
  );
  console.log(
    `Generated ${generatedQuestions} original grammar questions in ${packages.length} lessons; excluded 0. Oxford-derived vocabulary content was skipped.`,
  );
}

main().catch((error: unknown) => {
  console.error("Question generation failed:", error);
  process.exitCode = 1;
});
