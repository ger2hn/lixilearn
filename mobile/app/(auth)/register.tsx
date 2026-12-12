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
import {
  createUserWithEmailAndPassword,
  updateProfile,
} from "firebase/auth";
import { router } from "expo-router";
import { theme } from "@/constants/theme";
import { authStyles } from "@/components/auth/authStyles";
import AuthBrand from "@/components/auth/AuthBrand";
import { api, isMockMode } from "@/services/api";
import { getFirebaseAuth } from "@/services/firebase";
import { withAuthRequestTimeout } from "@/services/auth-request";
import { strings } from "@/constants/strings";
import { getPostAuthDestination } from "@/services/onboarding";
import StyledTextInput from "@/components/ui/StyledTextInput";

export default function RegisterScreen() {
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [consentData, setConsentData] = useState(false);
  const [accountCreated, setAccountCreated] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleRegister = async () => {
    const normalizedEmail = email.trim();
    const normalizedName = displayName.trim();
    if (!normalizedName || !normalizedEmail || password.length < 6) {
      setErrorMessage(
        strings.auth.invalidRegister,
      );
      return;
    }
    if (!consentData) {
      setErrorMessage(strings.auth.consentRequired);
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);
    try {
      const updatedProfile = await withAuthRequestTimeout(async () => {
        if (isMockMode) {
          return api.updateMe({ displayName: normalizedName, consentData: true });
        } else {
          const auth = getFirebaseAuth();
          const user = auth.currentUser;
          if (accountCreated && user) {
            await updateProfile(user, { displayName: normalizedName });
          } else {
            const credential = await createUserWithEmailAndPassword(
              auth,
              normalizedEmail,
              password,
            );
            setAccountCreated(true);
            await updateProfile(credential.user, {
              displayName: normalizedName,
            });
          }
          return api.updateMe({
            displayName: normalizedName,
            consentData: true,
          });
        }
      });
      router.replace(getPostAuthDestination(updatedProfile));
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : strings.auth.registerFailed,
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
            <Text style={authStyles.title}>{strings.auth.registerTitle}</Text>
            <Text style={authStyles.subtitle}>
              {strings.auth.registerSubtitle}
            </Text>

            <Text style={authStyles.label}>{strings.auth.displayName}</Text>
            <StyledTextInput
              frameStyle={authStyles.inputFrame}
              accessibilityLabel={strings.auth.displayName}
              style={authStyles.input}
              value={displayName}
              onChangeText={setDisplayName}
              placeholder={strings.auth.namePlaceholder}
              placeholderTextColor={theme.colors.placeholder}
              autoComplete="name"
              textContentType="name"
              editable={!isSubmitting}
            />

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
              autoComplete="new-password"
              textContentType="newPassword"
              editable={!isSubmitting}
            />

            <TouchableOpacity
              accessibilityRole="checkbox"
              accessibilityState={{ checked: consentData }}
              style={authStyles.consentRow}
              onPress={() => setConsentData((value) => !value)}
              disabled={isSubmitting}
            >
              <View
                style={[
                  authStyles.checkbox,
                  consentData && authStyles.checkboxChecked,
                ]}
              >
                {consentData ? (
                  <Text style={authStyles.checkmark}>✓</Text>
                ) : null}
              </View>
              <Text style={authStyles.consentText}>
                {strings.auth.consentText}
              </Text>
            </TouchableOpacity>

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
              onPress={handleRegister}
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <ActivityIndicator color={theme.colors.white} />
              ) : (
                <Text style={authStyles.primaryButtonText}>
                  {accountCreated ? strings.auth.retryRegister : strings.auth.register}
                </Text>
              )}
            </TouchableOpacity>

            <View style={authStyles.footer}>
              <Text style={authStyles.footerText}>{strings.auth.hasAccount}</Text>
              <TouchableOpacity
                accessibilityRole="button"
                onPress={() => router.replace("/(auth)/login")}
              >
                <Text style={authStyles.link}>{strings.auth.login}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

