import { StyleSheet } from "react-native";
import { theme } from "@/constants/theme";

export const profileHistoryStyles = StyleSheet.create({
  section: {
    marginTop: theme.spacing.xlarge,
  },
  title: {
    marginBottom: theme.spacing.small,
    color: theme.colors.text,
    fontSize: theme.typography.subtitle,
    fontWeight: "700",
  },
  summaryCard: {
    flexDirection: "row",
    justifyContent: "space-around",
    marginBottom: theme.spacing.large,
    padding: theme.spacing.large,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.medium,
    backgroundColor: theme.colors.surfaceMuted,
  },
  summaryItem: {
    alignItems: "center",
  },
  summaryValue: {
    color: theme.colors.primaryDark,
    fontSize: theme.typography.title,
    fontWeight: "700",
  },
  summaryLabel: {
    marginTop: theme.spacing.xsmall,
    color: theme.colors.textMuted,
    fontSize: theme.typography.small,
  },
  dayHeading: {
    marginTop: theme.spacing.medium,
    marginBottom: theme.spacing.small,
    color: theme.colors.textMuted,
    fontSize: theme.typography.small,
    fontWeight: "700",
  },
  rowCard: {
    marginBottom: theme.spacing.small,
    padding: theme.spacing.medium,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.medium,
    backgroundColor: theme.colors.surface,
  },
  rowTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: theme.spacing.xsmall,
  },
  badgesLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing.xsmall,
  },
  typeBadge: {
    paddingHorizontal: theme.spacing.small,
    paddingVertical: theme.spacing.xsmall,
    borderRadius: theme.radius.small,
    backgroundColor: theme.colors.surfaceMuted,
  },
  typeBadgeText: {
    color: theme.colors.primaryDark,
    fontSize: theme.typography.small,
    fontWeight: "600",
  },
  aiBadge: {
    paddingHorizontal: theme.spacing.small,
    paddingVertical: theme.spacing.xsmall,
    borderRadius: theme.radius.small,
    backgroundColor: theme.colors.primary,
  },
  aiBadgeText: {
    color: theme.colors.white,
    fontSize: theme.typography.small,
    fontWeight: "700",
  },
  statusCorrect: {
    color: theme.colors.success,
    fontSize: theme.typography.small,
    fontWeight: "700",
  },
  statusIncorrect: {
    color: theme.colors.error,
    fontSize: theme.typography.small,
    fontWeight: "700",
  },
  contentText: {
    color: theme.colors.text,
    fontSize: theme.typography.body,
    lineHeight: theme.typography.lineHeight,
  },
  metaText: {
    marginTop: theme.spacing.xsmall,
    color: theme.colors.textMuted,
    fontSize: theme.typography.small,
  },
  stateBox: {
    alignItems: "center",
    paddingVertical: theme.spacing.large,
  },
  stateText: {
    marginTop: theme.spacing.small,
    color: theme.colors.textMuted,
    fontSize: theme.typography.body,
    textAlign: "center",
  },
  errorText: {
    color: theme.colors.error,
    fontSize: theme.typography.body,
    textAlign: "center",
  },
  actionButton: {
    minHeight: theme.sizes.touchTarget,
    justifyContent: "center",
    alignItems: "center",
    marginTop: theme.spacing.medium,
    paddingHorizontal: theme.spacing.xlarge,
    borderRadius: theme.radius.medium,
    backgroundColor: theme.colors.surfaceMuted,
  },
  actionButtonText: {
    color: theme.colors.primaryDark,
    fontSize: theme.typography.body,
    fontWeight: "600",
  },
});
