import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  FirebaseError,
  getApps,
  initializeApp,
  type FirebaseApp,
} from "firebase/app";
import {
  connectAuthEmulator,
  getAuth,
  getReactNativePersistence,
  initializeAuth,
  type Auth,
} from "firebase/auth";
import { Platform } from "react-native";

const demoFirebaseConfig = {
  apiKey: "demo-api-key",
  authDomain: "demo-lixilearn.firebaseapp.com",
  projectId: "demo-lixilearn",
  appId: "1:000000000000:web:demolixilearn",
};

const authEmulatorConnections = new WeakSet<Auth>();
let firebaseApp: FirebaseApp | undefined;
let authInstance: Auth | undefined;

function getFirebaseApp(): FirebaseApp {
  if (firebaseApp) {
    return firebaseApp;
  }

  const firebaseConfig = {
    apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY?.trim(),
    authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN?.trim(),
    projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID?.trim(),
    appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID?.trim(),
  };
  const emulatorUrl =
    process.env.EXPO_PUBLIC_FIREBASE_AUTH_EMULATOR_URL?.trim();
  const mockMode =
    __DEV__ && process.env.EXPO_PUBLIC_USE_MOCK === "true";
  const missingValues = [
    ["EXPO_PUBLIC_FIREBASE_API_KEY", firebaseConfig.apiKey],
    ["EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN", firebaseConfig.authDomain],
    ["EXPO_PUBLIC_FIREBASE_PROJECT_ID", firebaseConfig.projectId],
    ["EXPO_PUBLIC_FIREBASE_APP_ID", firebaseConfig.appId],
  ]
    .filter(([, value]) => !value)
    .map(([key]) => key);

  if (!mockMode && !emulatorUrl && missingValues.length > 0) {
    throw new Error(
      `Thiếu cấu hình Firebase: ${missingValues.join(", ")}. Hãy điền mobile/.env hoặc cấu hình Auth Emulator.`,
    );
  }

  const config = {
    apiKey: firebaseConfig.apiKey || demoFirebaseConfig.apiKey,
    authDomain: firebaseConfig.authDomain || demoFirebaseConfig.authDomain,
    projectId: firebaseConfig.projectId || demoFirebaseConfig.projectId,
    appId: firebaseConfig.appId || demoFirebaseConfig.appId,
  };

  firebaseApp =
    getApps().find((app) => app.name === "[DEFAULT]") ??
    initializeApp(config);
  return firebaseApp;
}

export const getFirebaseAuth = (): Auth => {
  if (authInstance) {
    return authInstance;
  }

  const app = getFirebaseApp();
  if (Platform.OS === "web") {
    authInstance = getAuth(app);
  } else {
    try {
      authInstance = initializeAuth(app, {
        persistence: getReactNativePersistence(AsyncStorage),
      });
    } catch (error) {
      if (
        error instanceof FirebaseError &&
        error.code === "auth/already-initialized"
      ) {
        authInstance = getAuth(app);
      } else {
        throw error;
      }
    }
  }

  const emulatorUrl =
    process.env.EXPO_PUBLIC_FIREBASE_AUTH_EMULATOR_URL?.trim();
  if (emulatorUrl && !authEmulatorConnections.has(authInstance)) {
    connectAuthEmulator(authInstance, emulatorUrl, {
      disableWarnings: true,
    });
    authEmulatorConnections.add(authInstance);
  }

  return authInstance;
};
