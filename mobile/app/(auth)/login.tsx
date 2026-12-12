import { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { signInWithEmailAndPassword } from "firebase/auth";
import { router } from "expo-router";
import { theme } from "@/constants/theme";
import { authStyles } from "@/components/auth/authStyles";
import AuthBrand from "@/components/auth/AuthBrand";
import { getFirebaseAuth } from "@/services/firebase";
import { isMockMode } from "@/services/api";
import { withAuthRequestTimeout } from "@/services/auth-request";
import { strings } from "@/constants/strings";
import StyledTextInput from "@/components/ui/StyledTextInput";

export default function LoginScreen() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleLogin = async () => {
    const normalizedEmail = email.trim();
    if (!normalizedEmail || !password) {
      setErrorMessage(strings.auth.invalidLogin);
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);
    try {
      if (!isMockMode) {
        await withAuthRequestTimeout(() =>
          signInWithEmailAndPassword(
            getFirebaseAuth(),
            normalizedEmail,
            password,
          ),
        );
      }
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : strings.auth.loginFailed,
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={authStyles.safeArea}>
      <KeyboardAvoidingView
        style={authStyles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={authStyles.content}
          keyboardShouldPersistTaps="handled"
        >
          <View style={authStyles.card}>
            <AuthBrand />
            <Text style={authStyles.title}>{strings.auth.loginTitle}</Text>
            <Text style={authStyles.subtitle}>
              {strings.auth.loginSubtitle}
            </Text>

            <Text style={authStyles.label}>{strings.auth.email}</Text>
            <StyledTextInput
              frameStyle={authStyles.inputFrame}
              accessibilityLabel={strings.auth.email}
              style={authStyles.input}
              value={email}
              onChangeText={setEmail}
              placeholder={strings.auth.emailPlaceholder}
              placeholderTextColor={theme.colors.placeholder}
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              textContentType="emailAddress"
              editable={!isSubmitting}
            />

            <Text style={authStyles.label}>{strings.auth.password}</Text>
            <StyledTextInput
              frameStyle={authStyles.inputFrame}
              accessibilityLabel={strings.auth.password}
              style={authStyles.input}
              value={password}
              onChangeText={setPassword}
              placeholder={strings.auth.passwordPlaceholder}
              placeholderTextColor={theme.colors.placeholder}
              secureTextEntry
              autoComplete="password"
              textContentType="password"
              editable={!isSubmitting}
            />

            {errorMessage ? (
              <Text accessibilityRole="alert" style={authStyles.error}>
                {errorMessage}
              </Text>
            ) : null}

            <TouchableOpacity
              accessibilityRole="button"
              style={[
                authStyles.primaryButton,
                isSubmitting && authStyles.disabled,
              ]}
              onPress={handleLogin}
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <ActivityIndicator color={theme.colors.white} />
              ) : (
                <Text style={authStyles.primaryButtonText}>{strings.auth.login}</Text>
              )}
            </TouchableOpacity>

            <View style={authStyles.footer}>
              <Text style={authStyles.footerText}>{strings.auth.noAccount}</Text>
              <TouchableOpacity
                accessibilityRole="button"
                onPress={() => router.push("/(auth)/register")}
              >
                <Text style={authStyles.link}>{strings.auth.signUp}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

