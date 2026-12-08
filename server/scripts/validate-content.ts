import path from "node:path";
import { loadContentPackages } from "../src/services/content-files";

async function main(): Promise<void> {
  const grammarDirectory = path.resolve(__dirname, "../content/grammar");
  const packages = await loadContentPackages(grammarDirectory);
  const questionCount = packages.reduce(
    (total, contentPackage) => total + contentPackage.questions.length,
    0,
  );
  console.log(
    `Validated ${packages.length} content packages and ${questionCount} questions.`,
  );
}

main().catch((error: unknown) => {
  console.error("Content validation failed:", error);
  process.exitCode = 1;
});
