import { useCallback, useEffect, useState } from "react";
import { router } from "expo-router";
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
import { signOut, updateProfile } from "firebase/auth";
import Header from "@/components/ui/Header";
import PasswordSection from "@/components/profile/PasswordSection";
import { theme } from "@/constants/theme";
import { authStyles } from "@/components/auth/authStyles";
import { api, isMockMode, type UserProfile } from "@/services/api";
import { getFirebaseAuth } from "@/services/firebase";
import { strings } from "@/constants/strings";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import { getAuthRequestErrorMessage } from "@/services/auth-request";
import { clearLocalChatHistory } from "@/services/chat-history";
import StyledTextInput from "@/components/ui/StyledTextInput";
import { commonStyles } from "@/components/ui/commonStyles";

export default function ProfileScreen() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [displayName, setDisplayName] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [confirmingSignOut, setConfirmingSignOut] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const loadProfile = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const currentProfile = await api.getMe();
      setProfile(currentProfile);
      setDisplayName(currentProfile.displayName);
    } catch (error) {
      setErrorMessage(getAuthRequestErrorMessage(error));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  const handleSave = async () => {
    const normalizedName = displayName.trim();
    if (!normalizedName || !profile) {
      setErrorMessage(strings.profile.emptyName);
      return;
    }

    setIsSaving(true);
    setErrorMessage(null);
    setNotice(null);
    try {
      const updatedProfile = await api.updateMe({
        displayName: normalizedName,
        consentData: profile.consentData,
      });
      const user = isMockMode ? null : getFirebaseAuth().currentUser;
      if (user) await updateProfile(user, { displayName: normalizedName });
      setProfile(updatedProfile);
      setDisplayName(updatedProfile.displayName);
      setNotice(strings.profile.saved);
    } catch (error) {
      setErrorMessage(getAuthRequestErrorMessage(error));
    } finally {
      setIsSaving(false);
    }
  };

  const handleSignOut = async () => {
    setErrorMessage(null);
    try {
      const userId = isMockMode ? "mock-user" : getFirebaseAuth().currentUser?.uid;
      if (userId) await clearLocalChatHistory(userId);
      await signOut(getFirebaseAuth());
    } catch (error) {
      setErrorMessage(getAuthRequestErrorMessage(error));
    }
  };

  const email = isMockMode
    ? strings.profile.mockEmail
    : getFirebaseAuth().currentUser?.email ?? "—";

  return (
    <SafeAreaView style={authStyles.safeArea}>
      <Header title={strings.profile.title} showBackButton={false} />
      <KeyboardAvoidingView style={authStyles.flex} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      {isLoading ? (
        <View style={authStyles.center}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text style={authStyles.helpText}>{strings.common.loading}</Text>
        </View>
      ) : errorMessage && !profile ? (
        <View style={authStyles.center}>
          <Text accessibilityRole="alert" style={authStyles.error}>
            {errorMessage}
          </Text>
          <TouchableOpacity
            accessibilityRole="button"
            style={authStyles.secondaryButton}
            onPress={loadProfile}
          >
            <Text style={authStyles.secondaryButtonText}>{strings.profile.retry}</Text>
          </TouchableOpacity>
        </View>
      ) : profile ? (
        <ScrollView
          contentContainerStyle={[authStyles.profileScrollContent, commonStyles.formContent]}
          keyboardShouldPersistTaps="handled"
        >
          {isMockMode ? (
            <Text style={authStyles.helpText}>{strings.profile.mockEnabled}</Text>
          ) : null}

          <Text style={authStyles.label}>{strings.profile.email}</Text>
          <Text style={authStyles.readOnly}>{email}</Text>
          <Text style={authStyles.label}>{strings.profile.displayName}</Text>
          <StyledTextInput
            frameStyle={authStyles.inputFrame}
            accessibilityLabel={strings.profile.displayName}
            style={authStyles.input}
            placeholderTextColor={theme.colors.placeholder}
            value={displayName}
            onChangeText={setDisplayName}
            editable={!isSaving}
            maxLength={80}
          />

          {errorMessage ? (
            <Text accessibilityRole="alert" style={authStyles.error}>
              {errorMessage}
            </Text>
          ) : null}
          {notice ? <Text style={authStyles.notice}>{notice}</Text> : null}
          <TouchableOpacity
            accessibilityRole="button"
            style={authStyles.secondaryButton}
            onPress={() => router.push({ pathname: "/onboarding", params: { edit: "1" } })}
          >
            <Text style={authStyles.secondaryButtonText}>{strings.onboarding.updateGoals}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            accessibilityRole="button"
            style={[authStyles.primaryButton, isSaving && authStyles.disabled]}
            onPress={handleSave}
            disabled={isSaving}
          >
            {isSaving ? (
              <ActivityIndicator color={theme.colors.white} />
            ) : (
              <Text style={authStyles.primaryButtonText}>{strings.profile.save}</Text>
            )}
          </TouchableOpacity>

          {isMockMode ? (
            <>
              <Text style={authStyles.sectionTitle}>{strings.profile.securityTitle}</Text>
              <Text style={authStyles.helpText}>
                {strings.profile.mockPasswordUnavailable}
              </Text>
            </>
          ) : (
            <PasswordSection />
          )}

          {!isMockMode ? (
            <TouchableOpacity
              accessibilityRole="button"
              style={authStyles.signOutButton}
              onPress={() => setConfirmingSignOut(true)}
            >
              <Text style={authStyles.signOutText}>{strings.profile.signOut}</Text>
            </TouchableOpacity>
          ) : null}
        </ScrollView>
      ) : null}
      </KeyboardAvoidingView>
      <ConfirmDialog
        visible={confirmingSignOut}
        title={strings.profile.confirmSignOutTitle}
        message={strings.profile.confirmSignOutMessage}
        confirmLabel={strings.profile.signOut}
        cancelLabel={strings.common.cancel}
        onCancel={() => setConfirmingSignOut(false)}
        onConfirm={() => { setConfirmingSignOut(false); void handleSignOut(); }}
      />
    </SafeAreaView>
  );
}
