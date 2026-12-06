import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  SafeAreaView,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { signOut, updateProfile } from "firebase/auth";
import Header from "@/components/ui/Header";
import AttemptHistorySection from "@/components/profile/AttemptHistorySection";
import PasswordSection from "@/components/profile/PasswordSection";
import { theme } from "@/constants/theme";
import { authStyles } from "@/components/auth/authStyles";
import { useAttemptHistory } from "@/hooks/useAttemptHistory";
import { api, isMockMode, type UserProfile } from "@/services/api";
import { getFirebaseAuth } from "@/services/firebase";
import { strings } from "@/constants/strings";
import { getAuthRequestErrorMessage } from "@/services/auth-request";

export default function ProfileScreen() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [displayName, setDisplayName] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const history = useAttemptHistory();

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

  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const { contentOffset, layoutMeasurement, contentSize } = event.nativeEvent;
    if (contentOffset.y + layoutMeasurement.height >= contentSize.height - 140) {
      void history.loadMore();
    }
  };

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
      {isLoading ? (
        <View style={authStyles.center}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text style={authStyles.helpText}>{strings.profile.loading}</Text>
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
          contentContainerStyle={authStyles.profileScrollContent}
          keyboardShouldPersistTaps="handled"
          onScroll={handleScroll}
          scrollEventThrottle={200}
        >
          {isMockMode ? (
            <Text style={authStyles.helpText}>{strings.profile.mockEnabled}</Text>
          ) : null}

          <Text style={authStyles.label}>{strings.profile.email}</Text>
          <Text style={authStyles.readOnly}>{email}</Text>
          <Text style={authStyles.label}>{strings.profile.displayName}</Text>
          <TextInput
            accessibilityLabel={strings.profile.displayName}
            style={authStyles.input}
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

          <AttemptHistorySection
            items={history.items}
            summary={history.summary}
            isLoading={history.isLoading}
            isLoadingMore={history.isLoadingMore}
            error={history.error}
            loadMoreError={history.loadMoreError}
            hasMore={history.hasMore}
            onRetry={() => void history.loadHistory()}
            onLoadMore={() => void history.loadMore()}
          />

          {!isMockMode ? (
            <TouchableOpacity
              accessibilityRole="button"
              style={authStyles.signOutButton}
              onPress={handleSignOut}
            >
              <Text style={authStyles.signOutText}>{strings.profile.signOut}</Text>
            </TouchableOpacity>
          ) : null}
        </ScrollView>
      ) : null}
    </SafeAreaView>
  );
}
