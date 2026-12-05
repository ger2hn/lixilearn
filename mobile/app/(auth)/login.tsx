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
import { signInWithEmailAndPassword } from "firebase/auth";
import { router } from "expo-router";
import { theme } from "@/constants/theme";
import { authStyles } from "@/components/auth/authStyles";
import { getFirebaseAuth } from "@/services/firebase";
import { isMockMode } from "@/services/api";
import { withAuthRequestTimeout } from "@/services/auth-request";

export default function LoginScreen() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleLogin = async () => {
    const normalizedEmail = email.trim();
    if (!normalizedEmail || !password) {
      setErrorMessage("Nhập email và mật khẩu để tiếp tục.");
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
      router.replace("/(tabs)");
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Đăng nhập không thành công. Hãy thử lại.",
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
            <Text style={authStyles.title}>Chào mừng bạn</Text>
            <Text style={authStyles.subtitle}>
              Đăng nhập để tiếp tục học cùng LixiLearn.
            </Text>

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
              placeholder="Nhập mật khẩu"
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
                <Text style={authStyles.primaryButtonText}>Đăng nhập</Text>
              )}
            </TouchableOpacity>

            <View style={authStyles.footer}>
              <Text style={authStyles.footerText}>Chưa có tài khoản?</Text>
              <TouchableOpacity
                accessibilityRole="button"
                onPress={() => router.push("/(auth)/register")}
              >
                <Text style={authStyles.link}>Đăng ký</Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

