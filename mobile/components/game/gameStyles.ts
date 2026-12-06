import { StyleSheet } from "react-native";
import { theme } from "@/constants/theme";

export const gameStyles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  content: {
    flexGrow: 1,
    padding: theme.spacing.large,
  },
  progress: {
    marginBottom: theme.spacing.large,
    color: theme.colors.textMuted,
    fontSize: theme.typography.body,
    textAlign: "center",
  },
  questionCard: {
    padding: theme.spacing.xlarge,
    borderRadius: theme.radius.large,
    backgroundColor: theme.colors.surface,
  },
  prompt: {
    color: theme.colors.text,
    fontSize: theme.typography.subtitle,
    fontWeight: "700",
    lineHeight: theme.typography.lineHeight,
  },
  englishPrompt: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.body,
    lineHeight: theme.typography.lineHeight,
    marginTop: theme.spacing.small,
  },
  sentenceMeaning: {
    color: theme.colors.primary,
    fontSize: theme.typography.body,
    lineHeight: theme.typography.lineHeight,
    marginTop: theme.spacing.small,
  },
  options: {
    marginTop: theme.spacing.large,
    gap: theme.spacing.small,
  },
  option: {
    minHeight: theme.sizes.touchTarget,
    justifyContent: "center",
    paddingHorizontal: theme.spacing.medium,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.medium,
  },
  optionSelected: {
    borderColor: theme.colors.primary,
    backgroundColor: theme.colors.surfaceMuted,
  },
  optionCorrect: {
    borderColor: theme.colors.success,
    backgroundColor: theme.colors.surface,
  },
  optionIncorrect: {
    borderColor: theme.colors.error,
    backgroundColor: theme.colors.surface,
  },
  optionText: {
    color: theme.colors.text,
    fontSize: theme.typography.body,
    lineHeight: theme.typography.lineHeight,
  },
  input: {
    minHeight: theme.sizes.touchTarget,
    marginTop: theme.spacing.large,
    paddingHorizontal: theme.spacing.medium,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.medium,
    color: theme.colors.text,
    fontSize: theme.typography.body,
  },
  answerLengthHint: {
    marginTop: theme.spacing.large,
    color: theme.colors.primary,
    fontSize: theme.typography.subtitle,
    letterSpacing: theme.spacing.small,
    textAlign: "center",
  },
  hintButton: {
    minHeight: theme.sizes.touchTarget,
    alignSelf: "flex-start",
    justifyContent: "center",
    marginTop: theme.spacing.small,
    paddingHorizontal: theme.spacing.medium,
  },
  hintButtonText: {
    color: theme.colors.primary,
    fontSize: theme.typography.body,
    fontWeight: "600",
  },
  arrangeContainer: {
    marginTop: theme.spacing.large,
    gap: theme.spacing.medium,
  },
  arrangeLabel: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.body,
  },
  arrangeTokens: {
    minHeight: theme.sizes.touchTarget,
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: theme.spacing.small,
  },
  arrangeToken: {
    minHeight: theme.sizes.touchTarget,
    justifyContent: "center",
    paddingHorizontal: theme.spacing.medium,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.medium,
    backgroundColor: theme.colors.surface,
  },
  arrangeTokenSelected: {
    borderColor: theme.colors.primary,
    backgroundColor: theme.colors.surfaceMuted,
  },
  arrangePlaceholder: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.body,
  },
  submitButton: {
    minHeight: theme.sizes.touchTarget,
    alignItems: "center",
    justifyContent: "center",
    marginTop: theme.spacing.large,
    borderRadius: theme.radius.medium,
    backgroundColor: theme.colors.primary,
  },
  buttonDisabled: { opacity: 0.5 },
  submitText: {
    color: theme.colors.white,
    fontSize: theme.typography.body,
    fontWeight: "700",
  },
  feedback: {
    marginTop: theme.spacing.large,
    padding: theme.spacing.large,
    borderRadius: theme.radius.medium,
    backgroundColor: theme.colors.surfaceMuted,
  },
  feedbackIncorrect: {
    backgroundColor: theme.colors.surfaceMuted,
  },
  feedbackTitle: {
    color: theme.colors.success,
    fontSize: theme.typography.subtitle,
    fontWeight: "700",
  },
  feedbackTitleIncorrect: {
    color: theme.colors.error,
  },
  feedbackText: {
    marginTop: theme.spacing.small,
    color: theme.colors.text,
    fontSize: theme.typography.body,
    lineHeight: theme.typography.lineHeight,
  },
  error: {
    marginTop: theme.spacing.medium,
    color: theme.colors.error,
    fontSize: theme.typography.body,
  },
  result: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: theme.spacing.xlarge,
  },
  resultTitle: {
    marginTop: theme.spacing.medium,
    color: theme.colors.text,
    fontSize: theme.typography.heading,
    fontWeight: "700",
    textAlign: "center",
  },
  resultText: {
    marginTop: theme.spacing.small,
    color: theme.colors.textMuted,
    fontSize: theme.typography.body,
    textAlign: "center",
  },
  lessonCard: {
    marginTop: theme.spacing.medium,
    padding: theme.spacing.large,
    borderRadius: theme.radius.medium,
    backgroundColor: theme.colors.surface,
  },
  lessonTitle: {
    color: theme.colors.text,
    fontSize: theme.typography.subtitle,
    fontWeight: "700",
  },
  secondaryButton: {
    minHeight: theme.sizes.touchTarget,
    alignItems: "center",
    justifyContent: "center",
    marginTop: theme.spacing.large,
    paddingHorizontal: theme.spacing.xlarge,
    borderRadius: theme.radius.medium,
    backgroundColor: theme.colors.primary,
  },
  secondaryButtonText: {
    color: theme.colors.white,
    fontSize: theme.typography.body,
    fontWeight: "600",
  },
});
