import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import { env } from "./config/env";

function initializeFirebaseApp() {
  const authEmulatorConfigured = Boolean(env.firebaseAuthEmulatorHost);
  const firestoreEmulatorConfigured = Boolean(env.firestoreEmulatorHost);

  if (authEmulatorConfigured !== firestoreEmulatorConfigured) {
    throw new Error(
      "Cấu hình Emulator chưa đầy đủ: cần đặt đồng thời FIREBASE_AUTH_EMULATOR_HOST và FIRESTORE_EMULATOR_HOST.",
    );
  }
  if (!env.firebaseProjectId) {
    throw new Error(
      "Thiếu FIREBASE_PROJECT_ID. Hãy cấu hình project Firebase trước khi khởi động server.",
    );
  }

  if (authEmulatorConfigured) {
    return initializeApp({ projectId: env.firebaseProjectId });
  }

  if (!env.googleApplicationCredentials) {
    throw new Error(
      "Thiếu GOOGLE_APPLICATION_CREDENTIALS. Hãy đặt đường dẫn service account ngoài repository hoặc cấu hình cả hai Emulator.",
    );
  }

  return initializeApp({
    credential: cert(env.googleApplicationCredentials),
    projectId: env.firebaseProjectId,
  });
}

const app =
  getApps().find((firebaseApp) => firebaseApp.name === "[DEFAULT]") ??
  initializeFirebaseApp();

export const auth = getAuth(app);
export const db = getFirestore(app);
