import dotenv from "dotenv";

dotenv.config();

const portValue = process.env.PORT ?? "3000";
const port = Number(portValue);

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error("PORT must be an integer between 1 and 65535");
}

export const env = {
  port,
  firebaseProjectId: process.env.FIREBASE_PROJECT_ID?.trim(),
  googleApplicationCredentials:
    process.env.GOOGLE_APPLICATION_CREDENTIALS?.trim(),
  firebaseAuthEmulatorHost:
    process.env.FIREBASE_AUTH_EMULATOR_HOST?.trim(),
  firestoreEmulatorHost: process.env.FIRESTORE_EMULATOR_HOST?.trim(),
  geminiApiKey: process.env.GEMINI_API_KEY,
  mlServiceUrl: process.env.ML_SERVICE_URL,
  webOrigins: (process.env.WEB_ORIGINS ?? "").split(",").map((origin) => origin.trim()).filter(Boolean),
};
