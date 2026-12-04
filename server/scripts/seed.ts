import path from "node:path";
import { loadContentPackages } from "../src/services/content-files";
import { seedContentPackages } from "../src/services/seed.service";

async function main(): Promise<void> {
  const contentDirectory = path.resolve(__dirname, "../content");
  const packages = await loadContentPackages(contentDirectory);
  await seedContentPackages(packages);

  const questionCount = packages.reduce(
    (total, contentPackage) => total + contentPackage.questions.length,
    0,
  );
  console.log(
    `Seeded ${packages.length} lessons and ${questionCount} questions idempotently.`,
  );
}

main().catch((error: unknown) => {
  console.error("Content seed failed:", error);
  process.exitCode = 1;
});
