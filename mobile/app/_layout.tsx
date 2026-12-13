import {
  DefaultTheme,
  ThemeProvider,
} from "@react-navigation/native";
import { useFonts } from "expo-font";
import { router, Stack, useSegments } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import * as Notifications from "expo-notifications";
import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  LogBox,
  Platform,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { onAuthStateChanged, type User } from "firebase/auth";
import { theme } from "@/constants/theme";
import { api, isMockMode } from "@/services/api";
import { getPostAuthDestination, resolveAuthRouteRedirect, resolveOnboardingDestination, shouldBlockProtectedNavigator, shouldRunRouteRedirect, shouldStartOnboardingCheck, type OnboardingGateState } from "@/services/onboarding";
import { getFirebaseAuth } from "@/services/firebase";
import { strings } from "@/constants/strings";
import { getAuthRequestErrorMessage } from "@/services/auth-request";
import "react-native-reanimated";

LogBox.ignoreLogs([
  /^expo-notifications: (?:Android )?Push notifications \(remote notifications\) functionality provided by expo-notifications was removed from Expo Go/,
]);

if (Platform.OS !== "web") Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

// Prevent the splash screen from auto-hiding before asset loading is complete.
SplashScreen.preventAutoHideAsync();
export default function RootLayout() {
  const segments = useSegments();
  const isAuthRoute = segments[0] === "(auth)";
  const isLoginRoute = isAuthRoute && segments[1] === "login";
  const isRegisterRoute = isAuthRoute && segments[1] === "register";
  const isOnboardingRoute = segments[0] === "onboarding";
  const [loaded] = useFonts({
    SpaceMono: require("../assets/fonts/SpaceMono-Regular.ttf"),
  });
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(isMockMode);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authRetry, setAuthRetry] = useState(0);
  const [onboardingState, setOnboardingState] = useState<OnboardingGateState>("loading");
  const [onboardingUid, setOnboardingUid] = useState<string | null>(null);
  const [onboardingRetry, setOnboardingRetry] = useState(0);
  const hasAuthUser = Boolean(authUser);
  const currentUid = isMockMode ? "mock-user" : authUser?.uid ?? null;
  const lastAuthRedirect = useRef<string | null>(null);
  const lastOnboardingRedirect = useRef<string | null>(null);
  const onboardingUidRef = useRef<string | null>(null);
  const activeUidRef = useRef<string | null>(null);
  const currentRoute = segments.join("/");

  useEffect(() => {
    if (currentRoute === lastAuthRedirect.current) lastAuthRedirect.current = null;
    if (currentRoute === "onboarding") lastOnboardingRedirect.current = null;
  }, [currentRoute]);

  useEffect(() => {
    if (activeUidRef.current === currentUid) return;
    activeUidRef.current = currentUid;
    lastAuthRedirect.current = null;
    lastOnboardingRedirect.current = null;
    onboardingUidRef.current = null;
    setOnboardingUid(null);
    setOnboardingState("loading");
  }, [currentUid]);

  useEffect(() => {
    if (loaded) {
      SplashScreen.hideAsync();
    }
  }, [loaded]);

  useEffect(() => {
    if (isMockMode) {
      setAuthReady(true);
      return;
    }

    try {
      return onAuthStateChanged(
        getFirebaseAuth(),
        (user) => {
          setAuthUser(user);
          setAuthReady(true);
          setAuthError(null);
        },
        (error) => {
          setAuthError(getAuthRequestErrorMessage(error));
          setAuthReady(true);
        },
      );
    } catch (error) {
      setAuthError(
        getAuthRequestErrorMessage(error),
      );
      setAuthReady(true);
    }
  }, [authRetry]);

  useEffect(() => {
    if (!loaded || !authReady) {
      return;
    }

    const target = resolveAuthRouteRedirect(isMockMode, hasAuthUser, isAuthRoute);
    const targetRoute = target?.slice(1) ?? null;
    if (target && targetRoute && shouldRunRouteRedirect(currentRoute, targetRoute, lastAuthRedirect.current)) {
      lastAuthRedirect.current = targetRoute;
      router.replace(target);
    } else if (!target) {
      lastAuthRedirect.current = null;
    }
  }, [authReady, currentRoute, hasAuthUser, isAuthRoute, loaded]);

  useEffect(() => {
    if (!loaded || !authReady || isRegisterRoute) return;
    const uid = currentUid;
    if (!uid) {
      onboardingUidRef.current = null;
      setOnboardingUid(null);
      return;
    }
    let active = true;
    if (shouldStartOnboardingCheck(uid, onboardingUidRef.current)) {
      onboardingUidRef.current = uid;
      setOnboardingUid(uid);
      setOnboardingState("loading");
    }
    void api.getMe().then((profile) => {
      if (!active) return;
      const destination = getPostAuthDestination(profile);
      const next: OnboardingGateState = destination === "/(tabs)" ? "complete" : "incomplete";
      setOnboardingState(next);
      const targetRoute = destination.slice(1);
      const shouldNavigate = isLoginRoute || destination === "/onboarding";
      if (shouldNavigate && shouldRunRouteRedirect(currentRoute, targetRoute, lastOnboardingRedirect.current)) {
        lastOnboardingRedirect.current = targetRoute;
        router.replace(destination);
      }
    }).catch(() => {
      if (active) setOnboardingState("error");
    });
    return () => { active = false; };
  }, [authReady, currentRoute, currentUid, isLoginRoute, isRegisterRoute, isOnboardingRoute, loaded, onboardingRetry]);

  if (!loaded) {
    return null;
  }

  if (!authReady) {
    return (
      <View style={styles.statusScreen}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
        <Text style={styles.statusText}>{strings.common.loading}</Text>
      </View>
    );
  }

  if (authError) {
    return (
      <View style={styles.statusScreen}>
        <Text style={styles.errorTitle}>{strings.common.authCheckFailed}</Text>
        <Text style={styles.statusText}>{authError}</Text>
        <TouchableOpacity
          accessibilityRole="button"
          style={styles.retryButton}
          onPress={() => {
            setAuthReady(false);
            setAuthError(null);
            setAuthRetry((value) => value + 1);
          }}
        >
          <Text style={styles.retryText}>{strings.common.retry}</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (
    (isMockMode && isAuthRoute) ||
    (!isMockMode && !authUser && !isAuthRoute)
  ) {
    return null;
  }

  const destination = resolveOnboardingDestination(onboardingUid !== currentUid ? "loading" : onboardingState);
  if (!isAuthRoute && !isOnboardingRoute && currentUid && shouldBlockProtectedNavigator(destination)) {
    if (destination === "retry") {
      return (
        <View style={styles.statusScreen}>
          <Text style={styles.errorTitle}>{strings.common.authCheckFailed}</Text>
          <Text style={styles.statusText}>{strings.onboarding.loadFailed}</Text>
          <TouchableOpacity accessibilityRole="button" style={styles.retryButton} onPress={() => { setOnboardingState("loading"); setOnboardingRetry((value) => value + 1); }}>
            <Text style={styles.retryText}>{strings.common.retry}</Text>
          </TouchableOpacity>
        </View>
      );
    }
    return (
      <View style={styles.statusScreen}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
        <Text style={styles.statusText}>{strings.common.loading}</Text>
      </View>
    );
  }

  return (
    <ThemeProvider value={DefaultTheme}>
      <Stack>
        <Stack.Screen
          name="(tabs)"
          options={{ headerShown: false, title: "" }}
        />
        <Stack.Screen
          name="(auth)"
          options={{ headerShown: false, title: "Tài khoản" }}
        />
        <Stack.Screen
          name="game"
          options={{ headerShown: false, title: "Luyện tập" }}
        />
        <Stack.Screen name="onboarding" options={{ headerShown: false, gestureEnabled: false }} />
        <Stack.Screen name="roadmaps/index" options={{ headerShown: false }} />
        <Stack.Screen name="practice/topics" options={{ headerShown: false }} />
        <Stack.Screen name="sessions" options={{ headerShown: false }} />
        <Stack.Screen name="+not-found" />
        <Stack.Screen
          name="word"
          options={{
            title: "Word Details",
            headerShown: false,
          }}
        />
        <Stack.Screen
          name="tenses/index"
          options={{
            title: "Tenses",
            headerShown: false,
          }}
        />
        <Stack.Screen
          name="sentences/index"
          options={{
            title: "Senses",
            headerShown: false,
          }}
        />
        <Stack.Screen
          name="tenses/[tense]"
          options={() => ({
            headerShown: false,
          })}
        />
        <Stack.Screen
          name="sentences/[sentence]"
          options={() => ({
            headerShown: false,
          })}
        />
      </Stack>
      <StatusBar style="auto" />
    </ThemeProvider>
  );
}

const styles = {
  statusScreen: {
    flex: 1,
    justifyContent: "center" as const,
    alignItems: "center" as const,
    padding: theme.spacing.xlarge,
    backgroundColor: theme.colors.background,
  },
  statusText: {
    marginTop: theme.spacing.medium,
    color: theme.colors.text,
    fontSize: theme.typography.body,
    textAlign: "center" as const,
  },
  errorTitle: {
    color: theme.colors.error,
    fontSize: theme.typography.subtitle,
    fontWeight: "700" as const,
    textAlign: "center" as const,
  },
  retryButton: {
    minHeight: theme.sizes.touchTarget,
    marginTop: theme.spacing.large,
    paddingHorizontal: theme.spacing.xlarge,
    borderRadius: theme.radius.medium,
    justifyContent: "center" as const,
    backgroundColor: theme.colors.primary,
  },
  retryText: {
    color: theme.colors.white,
    fontSize: theme.typography.body,
    fontWeight: "600" as const,
  },
};

