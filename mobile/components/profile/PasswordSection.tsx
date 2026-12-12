import { useState } from "react";
import {
  ActivityIndicator,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import {
  EmailAuthProvider,
  reauthenticateWithCredential,
  updatePassword,
} from "firebase/auth";
import { theme } from "@/constants/theme";
import { authStyles } from "@/components/auth/authStyles";
import { getFirebaseAuth } from "@/services/firebase";
import { strings } from "@/constants/strings";
import StyledTextInput from "@/components/ui/StyledTextInput";
import { commonStyles } from "@/components/ui/commonStyles";

function getPasswordErrorMessage(error: unknown): string {
  const code =
    typeof error === "object" && error !== null && "code" in error &&
    typeof error.code === "string"
      ? error.code
      : "";
  if (code === "auth/requires-recent-login") return strings.profile.reauthRequired;
  if (["auth/invalid-credential", "auth/wrong-password"].includes(code)) {
    return strings.profile.currentPasswordIncorrect;
  }
  if (code === "auth/weak-password") return strings.errors.authWeakPassword;
  if (
    code === "auth/network-request-failed" ||
    (error instanceof Error && /network request failed|failed to fetch/i.test(error.message))
  ) {
    return strings.errors.authNetwork;
  }
  return strings.profile.passwordUpdateFailed;
}

export default function PasswordSection() {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [isUpdating, setIsUpdating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const updateAccountPassword = async (): Promise<void> => {
    if (!currentPassword) {
      setError(strings.profile.currentPasswordRequired);
      setNotice(null);
      return;
    }
    if (newPassword.length < 6) {
      setError(strings.profile.passwordTooShort);
      setNotice(null);
      return;
    }
    const user = getFirebaseAuth().currentUser;
    if (!user?.email) {
      setError(strings.profile.passwordUpdateFailed);
      return;
    }

    setIsUpdating(true);
    setError(null);
    setNotice(null);
    try {
      const credential = EmailAuthProvider.credential(user.email, currentPassword);
      await reauthenticateWithCredential(user, credential);
      await updatePassword(user, newPassword);
      setCurrentPassword("");
      setNewPassword("");
      setNotice(strings.profile.passwordUpdated);
    } catch (caughtError) {
      setError(getPasswordErrorMessage(caughtError));
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <View style={commonStyles.formContent}>
      <Text style={authStyles.sectionTitle}>{strings.profile.securityTitle}</Text>
      <Text style={authStyles.label}>{strings.profile.currentPassword}</Text>
      <StyledTextInput
        frameStyle={authStyles.inputFrame}
        accessibilityLabel={strings.profile.currentPassword}
        style={authStyles.input}
        value={currentPassword}
        onChangeText={setCurrentPassword}
        placeholder={strings.profile.passwordPlaceholder}
        placeholderTextColor={theme.colors.placeholder}
        secureTextEntry
        autoComplete="current-password"
        textContentType="password"
        editable={!isUpdating}
      />
      <Text style={authStyles.label}>{strings.profile.newPassword}</Text>
      <StyledTextInput
        frameStyle={authStyles.inputFrame}
        accessibilityLabel={strings.profile.newPassword}
        style={authStyles.input}
        value={newPassword}
        onChangeText={setNewPassword}
        placeholder={strings.profile.passwordPlaceholder}
        placeholderTextColor={theme.colors.placeholder}
        secureTextEntry
        autoComplete="new-password"
        textContentType="newPassword"
        editable={!isUpdating}
      />
      {error ? (
        <Text accessibilityRole="alert" style={authStyles.error}>
          {error}
        </Text>
      ) : null}
      {notice ? <Text style={authStyles.notice}>{notice}</Text> : null}
      <TouchableOpacity
        accessibilityRole="button"
        style={[authStyles.secondaryButton, isUpdating && authStyles.disabled]}
        onPress={updateAccountPassword}
        disabled={isUpdating}
      >
        {isUpdating ? (
          <ActivityIndicator color={theme.colors.white} />
        ) : (
          <Text style={authStyles.secondaryButtonText}>
            {strings.profile.updatePassword}
          </Text>
        )}
      </TouchableOpacity>
    </View>
  );
}
