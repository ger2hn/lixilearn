import path from "node:path";
import dotenv from "dotenv";
import { loadContentPackages } from "../src/services/content-files";

dotenv.config();

function configureFirebaseMode(): void {
  const realMode = process.argv.includes("--real");
  const authEmulatorHost = process.env.FIREBASE_AUTH_EMULATOR_HOST;
  const firestoreEmulatorHost = process.env.FIRESTORE_EMULATOR_HOST;

  if (realMode) {
    if (authEmulatorHost || firestoreEmulatorHost) {
      throw new Error(
        "Seed --real bị dừng vì biến Emulator đang được đặt. Xóa FIREBASE_AUTH_EMULATOR_HOST và FIRESTORE_EMULATOR_HOST để tránh ghi nhầm dữ liệu.",
      );
    }
    return;
  }

  if (Boolean(authEmulatorHost) !== Boolean(firestoreEmulatorHost)) {
    throw new Error(
      "Seed Emulator cần đặt đồng thời FIREBASE_AUTH_EMULATOR_HOST và FIRESTORE_EMULATOR_HOST.",
    );
  }
  if (!authEmulatorHost && !firestoreEmulatorHost) {
    process.env.FIREBASE_AUTH_EMULATOR_HOST = "127.0.0.1:9099";
    process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8080";
  }
  if (!process.env.FIREBASE_PROJECT_ID) {
    process.env.FIREBASE_PROJECT_ID = "demo-lixilearn";
  }
}

async function main(): Promise<void> {
  configureFirebaseMode();
  const grammarDirectory = path.resolve(__dirname, "../content/grammar");
  const packages = await loadContentPackages(grammarDirectory);
  const { seedContentPackages } = await import(
    "../src/services/seed.service.js"
  );
  await seedContentPackages(packages);
  const { seedPlacementBank } = await import("../src/services/placement-bank.js");
  const placementCount = await seedPlacementBank();

  const questionCount = packages.reduce(
    (total, contentPackage) => total + contentPackage.questions.length,
    0,
  );
  console.log(
    `Seeded ${packages.length} lessons, ${questionCount} grammar questions, and ${placementCount} placement questions idempotently.`,
  );
}

main().catch((error: unknown) => {
  console.error("Content seed failed:", error);
  process.exitCode = 1;
});
