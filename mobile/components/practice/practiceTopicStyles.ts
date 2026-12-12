import { StyleSheet } from "react-native";
import { theme } from "@/constants/theme";
import { commonStyles } from "@/components/ui/commonStyles";

export const practiceTopicStyles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.colors.background },
  content: { ...commonStyles.listContent, padding: theme.spacing.large, paddingBottom: theme.spacing.xxlarge },
  description: { color: theme.colors.textMuted, fontSize: theme.typography.body, lineHeight: theme.typography.lineHeight, marginBottom: theme.spacing.large },
  sectionTitle: { color: theme.colors.text, fontSize: theme.typography.subtitle, fontWeight: "700", marginVertical: theme.spacing.medium },
  topicCard: { backgroundColor: theme.colors.surface, borderColor: theme.colors.border, borderWidth: 1, borderRadius: theme.radius.medium, marginBottom: theme.spacing.medium, padding: theme.spacing.large },
  topicTitle: { color: theme.colors.text, fontSize: theme.typography.body, fontWeight: "700" },
  levels: { flexDirection: "row", flexWrap: "wrap", gap: theme.spacing.small, marginTop: theme.spacing.medium },
  levelButton: { minWidth: 88, minHeight: theme.sizes.touchTarget, padding: theme.spacing.small, borderRadius: theme.radius.small, backgroundColor: theme.colors.surfaceMuted, alignItems: "center", justifyContent: "center" },
  levelCompleted: { backgroundColor: theme.colors.success },
  levelText: { color: theme.colors.text, fontSize: theme.typography.body, fontWeight: "600" },
  levelMeta: { color: theme.colors.textMuted, fontSize: theme.typography.small },
  levelCompletedText: { color: theme.colors.white },
  state: { flex: 1, alignItems: "center", justifyContent: "center", padding: theme.spacing.xlarge },
  stateText: { marginTop: theme.spacing.medium, color: theme.colors.textMuted, fontSize: theme.typography.body, textAlign: "center" },
  error: { color: theme.colors.error, fontSize: theme.typography.body, textAlign: "center" },
  retry: { minHeight: theme.sizes.touchTarget, marginTop: theme.spacing.large, paddingHorizontal: theme.spacing.xlarge, borderRadius: theme.radius.medium, backgroundColor: theme.colors.primary, justifyContent: "center", alignItems: "center" },
  retryText: { color: theme.colors.white, fontSize: theme.typography.body, fontWeight: "600", textAlign: "center" },
});
