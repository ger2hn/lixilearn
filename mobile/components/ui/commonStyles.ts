import { Platform, StyleSheet, type TextStyle, type ViewStyle } from "react-native";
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
    width: "auto",
    minWidth: 0,
    minHeight: theme.sizes.controlHeight,
    paddingHorizontal: 0,
    paddingVertical: 0,
    borderWidth: 0,
    backgroundColor: "transparent",
    color: theme.colors.text,
    fontSize: theme.typography.body,
    ...Platform.select({
      web: { outlineStyle: "none", outlineWidth: 0 } as unknown as TextStyle,
    }),
  },
  horizontalScrollViewport: {
    width: "100%",
    minWidth: 0,
    flexShrink: 1,
    ...Platform.select({
      web: {
        scrollbarWidth: "thin",
        scrollbarColor: `${theme.colors.border} transparent`,
      } as ViewStyle,
    }),
  },
  focusedInputFrame: {
    borderWidth: 1,
    borderColor: "transparent",
  },
  focusedInputFrameActive: {
    borderColor: theme.colors.primary,
  },
});
