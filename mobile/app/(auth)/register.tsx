import { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  ScrollView,
  Text,
  TextInput,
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
import { api, isMockMode } from "@/services/api";
import { getFirebaseAuth } from "@/services/firebase";
import { withAuthRequestTimeout } from "@/services/auth-request";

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
        "Nhập tên, email hợp lệ và mật khẩu có ít nhất 6 ký tự.",
      );
      return;
    }
    if (!consentData) {
      setErrorMessage("Bạn cần đồng ý thu thập dữ liệu học tập để đăng ký.");
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);
    try {
      await withAuthRequestTimeout(async () => {
        if (isMockMode) {
          await api.updateMe({ displayName: normalizedName, consentData: true });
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
          await api.updateMe({
            displayName: normalizedName,
            consentData: true,
          });
        }
      });
      router.replace("/(tabs)");
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Không thể hoàn tất đăng ký. Hãy thử lại.",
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
            <Text style={authStyles.title}>Tạo tài khoản</Text>
            <Text style={authStyles.subtitle}>
              Đồng bộ tiến độ học tập của bạn trên LixiLearn.
            </Text>

            <Text style={authStyles.label}>Tên hiển thị</Text>
            <TextInput
              accessibilityLabel="Tên hiển thị"
              style={authStyles.input}
              value={displayName}
              onChangeText={setDisplayName}
              placeholder="Tên của bạn"
              autoComplete="name"
              textContentType="name"
              editable={!isSubmitting}
            />

            <Text style={authStyles.label}>Email</Text>
            <TextInput
              accessibilityLabel="Email"
              style={authStyles.input}
              value={email}
              onChangeText={setEmail}
              placeholder="you@example.com"
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              textContentType="emailAddress"
              editable={!isSubmitting}
            />

            <Text style={authStyles.label}>Mật khẩu</Text>
            <TextInput
              accessibilityLabel="Mật khẩu"
              style={authStyles.input}
              value={password}
              onChangeText={setPassword}
              placeholder="Ít nhất 6 ký tự"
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
                Tôi đồng ý để LixiLearn thu thập dữ liệu học tập nhằm lưu tiến
                độ và cá nhân hóa nội dung.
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
                  {accountCreated ? "Thử lưu lại" : "Tạo tài khoản"}
                </Text>
              )}
            </TouchableOpacity>

            <View style={authStyles.footer}>
              <Text style={authStyles.footerText}>Đã có tài khoản?</Text>
              <TouchableOpacity
                accessibilityRole="button"
                onPress={() => router.replace("/(auth)/login")}
              >
                <Text style={authStyles.link}>Đăng nhập</Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

