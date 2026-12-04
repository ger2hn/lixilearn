import AsyncStorage from "@react-native-async-storage/async-storage";
import { FirebaseError, getApp, getApps, initializeApp } from "firebase/app";
import {
  connectAuthEmulator,
  getAuth,
  getReactNativePersistence,
  initializeAuth,
  type Auth,
} from "firebase/auth";
import { Platform } from "react-native";

const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY ?? "demo-api-key",
  authDomain:
    process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN ??
    "demo-lixilearn.firebaseapp.com",
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID ?? "demo-lixilearn",
  appId:
    process.env.EXPO_PUBLIC_FIREBASE_APP_ID ??
    "1:000000000000:web:demolixilearn",
};

const firebaseApp =
  getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

let authInstance: Auth | undefined;

const getAuthEmulatorUrl = (): string => {
  const configuredUrl = process.env.EXPO_PUBLIC_FIREBASE_AUTH_EMULATOR_URL;
  if (configuredUrl) {
    return configuredUrl;
  }

  return Platform.OS === "android"
    ? "http://10.0.2.2:9099"
    : "http://localhost:9099";
};

export const getFirebaseAuth = (): Auth => {
  if (authInstance) {
    return authInstance;
  }

  try {
    authInstance = initializeAuth(firebaseApp, {
      persistence: getReactNativePersistence(AsyncStorage),
    });
  } catch (error) {
    if (
      error instanceof FirebaseError &&
      error.code === "auth/already-initialized"
    ) {
      authInstance = getAuth(firebaseApp);
    } else {
      throw error;
    }
  }

  if (__DEV__ && process.env.EXPO_PUBLIC_USE_MOCK !== "true") {
    connectAuthEmulator(authInstance, getAuthEmulatorUrl(), {
      disableWarnings: true,
    });
  }

  return authInstance;
};
