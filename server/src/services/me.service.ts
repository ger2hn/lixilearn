import { FieldValue } from "firebase-admin/firestore";
import { db } from "../firebase";
import type { OnboardingInput } from "./me-schema";

export interface MeUpdate {
  displayName: string;
  consentData: boolean;
}

export async function getOrCreateMe(
  uid: string,
  displayName: string | null,
): Promise<Record<string, unknown>> {
  const userRef = db.collection("users").doc(uid);

  await db.runTransaction(async (transaction) => {
    const snapshot = await transaction.get(userRef);
    if (snapshot.exists) {
      return;
    }

    const user = {
      displayName,
      role: "user",
      consentData: false,
      consentAt: null,
      createdAt: FieldValue.serverTimestamp(),
    };
    transaction.set(userRef, user);
  });

  const snapshot = await userRef.get();
  if (!snapshot.exists) {
    throw new Error("User profile was not created");
  }
  return { ...snapshot.data(), uid };
}

export async function updateMe(
  uid: string,
  update: MeUpdate,
): Promise<Record<string, unknown>> {
  const userRef = db.collection("users").doc(uid);

  await db.runTransaction(async (transaction) => {
    const snapshot = await transaction.get(userRef);
    const existing = snapshot.data();
    const consentAt = update.consentData
      ? existing?.consentData
        ? existing.consentAt
        : FieldValue.serverTimestamp()
      : null;
    const user = {
      displayName: update.displayName,
      role: existing?.role ?? "user",
      consentData: update.consentData,
      consentAt,
      createdAt: existing?.createdAt ?? FieldValue.serverTimestamp(),
    };

    transaction.set(userRef, user, { merge: true });
  });

  const snapshot = await userRef.get();
  if (!snapshot.exists) {
    throw new Error("User profile was not updated");
  }
  return { ...snapshot.data(), uid };
}

export async function updateOnboarding(
  uid: string,
  onboarding: OnboardingInput,
): Promise<Record<string, unknown>> {
  const userRef = db.collection("users").doc(uid);
  await db.runTransaction(async (transaction) => {
    const snapshot = await transaction.get(userRef);
    const existing = snapshot.data() ?? {};
    transaction.set(userRef, {
      ...existing,
      displayName: existing.displayName ?? null,
      role: existing.role ?? "user",
      consentData: existing.consentData ?? false,
      consentAt: existing.consentAt ?? null,
      createdAt: existing.createdAt ?? FieldValue.serverTimestamp(),
      onboarding: {
        ...onboarding,
        purposeNote: onboarding.purposeNote ?? null,
        dailyMinutes: onboarding.dailyMinutes ?? null,
        currentLevel: onboarding.currentLevel ?? null,
        completedAt: onboarding.completed
          ? FieldValue.serverTimestamp()
          : null,
      },
    }, { merge: true });
  });
  const snapshot = await userRef.get();
  if (!snapshot.exists) throw new Error("Onboarding was not updated");
  return { ...snapshot.data(), uid };
}
