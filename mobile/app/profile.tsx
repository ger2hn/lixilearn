import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  SafeAreaView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { signOut, updateProfile } from "firebase/auth";
import { router } from "expo-router";
import Header from "@/components/ui/Header";
import { theme } from "@/constants/theme";
import { authStyles } from "@/components/auth/authStyles";
import { api, isMockMode, type UserProfile } from "@/services/api";
import { getFirebaseAuth } from "@/services/firebase";

export default function ProfileScreen() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [displayName, setDisplayName] = useState("");
  const [isLoading, setIsLoading] = useState(true);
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
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Không thể tải thông tin hồ sơ.",
      );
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
      setErrorMessage("Tên hiển thị không được để trống.");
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
      if (user) {
        await updateProfile(user, { displayName: normalizedName });
      }
      setProfile(updatedProfile);
      setDisplayName(updatedProfile.displayName);
      setNotice("Đã lưu tên hiển thị.");
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Không thể lưu hồ sơ.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleSignOut = async () => {
    if (isMockMode) {
      router.back();
      return;
    }
    setErrorMessage(null);
    try {
      await signOut(getFirebaseAuth());
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Không thể đăng xuất.",
      );
    }
  };

  const email = isMockMode
    ? "Đăng nhập đã được bỏ qua"
    : getFirebaseAuth().currentUser?.email ?? "—";

  return (
    <SafeAreaView style={authStyles.safeArea}>
      <Header title="Hồ sơ" />
      {isLoading ? (
        <View style={authStyles.center}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text style={authStyles.helpText}>Đang tải hồ sơ...</Text>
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
            <Text style={authStyles.secondaryButtonText}>Thử lại</Text>
          </TouchableOpacity>
        </View>
      ) : profile ? (
        <View style={authStyles.profileContent}>
          {isMockMode ? (
            <Text style={authStyles.helpText}>
              Chế độ mock đang bật; tài khoản không bắt buộc.
            </Text>
          ) : null}

          <Text style={authStyles.label}>Email</Text>
          <Text style={authStyles.readOnly}>{email}</Text>

          <Text style={authStyles.label}>Tên hiển thị</Text>
          <TextInput
            accessibilityLabel="Tên hiển thị"
            style={authStyles.input}
            value={displayName}
            onChangeText={setDisplayName}
            editable={!isSaving}
            maxLength={80}
          />

          <Text style={authStyles.label}>Đồng ý dữ liệu học tập</Text>
          <Text style={authStyles.readOnly}>
            {profile.consentData ? "Đã đồng ý" : "Chưa đồng ý"}
          </Text>

          {errorMessage ? (
            <Text accessibilityRole="alert" style={authStyles.error}>
              {errorMessage}
            </Text>
          ) : null}
          {notice ? <Text style={authStyles.notice}>{notice}</Text> : null}

          <TouchableOpacity
            accessibilityRole="button"
            style={[
              authStyles.primaryButton,
              isSaving && authStyles.disabled,
            ]}
            onPress={handleSave}
            disabled={isSaving}
          >
            {isSaving ? (
              <ActivityIndicator color={theme.colors.white} />
            ) : (
              <Text style={authStyles.primaryButtonText}>Lưu thay đổi</Text>
            )}
          </TouchableOpacity>

          {!isMockMode ? (
            <TouchableOpacity
              accessibilityRole="button"
              style={authStyles.signOutButton}
              onPress={handleSignOut}
            >
              <Text style={authStyles.signOutText}>Đăng xuất</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      ) : null}
    </SafeAreaView>
  );
}

