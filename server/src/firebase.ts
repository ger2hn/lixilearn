import { getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import { env } from "./config/env";

const app =
  getApps().find((firebaseApp) => firebaseApp.name === "[DEFAULT]") ??
  initializeApp({ projectId: env.firebaseProjectId });

export const auth = getAuth(app);
export const db = getFirestore(app);
