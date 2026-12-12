import { Platform, StyleSheet } from "react-native";
import { theme } from "@/constants/theme";

export const commonStyles = StyleSheet.create({
  searchField: {
    minHeight: theme.sizes.controlHeight,
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing.small,
    paddingHorizontal: theme.spacing.large,
    borderRadius: theme.radius.round,
    backgroundColor: theme.colors.surfaceMuted,
  },
  searchInput: {
    flex: 1,
    minWidth: 0,
    minHeight: theme.sizes.controlHeight,
    paddingVertical: 0,
    color: theme.colors.text,
    fontSize: theme.typography.body,
    ...Platform.select({ web: { outlineStyle: "none", outlineWidth: 0 } }),
  },
  formInput: {
    width: "100%",
    minHeight: theme.sizes.controlHeight,
    paddingHorizontal: theme.spacing.medium,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.medium,
    backgroundColor: theme.colors.surface,
    color: theme.colors.text,
    fontSize: theme.typography.body,
    ...Platform.select({ web: { outlineStyle: "none", outlineWidth: 0 } }),
  },
  formContent: {
    width: "100%",
    maxWidth: theme.layout.contentMaxWidth,
    alignSelf: "center",
  },
  listContent: {
    width: "100%",
    maxWidth: theme.layout.listMaxWidth,
    alignSelf: "center",
  },
});
