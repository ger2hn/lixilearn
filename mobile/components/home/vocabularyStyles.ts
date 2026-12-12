import { StyleSheet } from "react-native";
import { theme } from "@/constants/theme";
import { commonStyles } from "@/components/ui/commonStyles";

export const vocabularyStyles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#F5F5F7",
  },
  headerActionButton: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  bookmarkIconContainer: {
    position: "relative",
  },
  bookmarkBadge: {
    position: "absolute",
    top: -5,
    right: -8,
    width: 18,
    height: 18,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 10,
    backgroundColor: "#4B79E4",
  },
  bookmarkBadgeText: {
    color: "white",
    fontSize: 10,
    fontWeight: "bold",
  },
  searchContainer: {
    ...commonStyles.searchField,
    marginHorizontal: theme.spacing.large,
    marginVertical: theme.spacing.small,
  },
  searchIcon: {},
  searchInput: commonStyles.searchInput,
  searchInputFrame: commonStyles.searchInputFrame,
  searchPromptContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginVertical: 8,
    paddingHorizontal: 16,
  },
  searchPrompt: {
    minHeight: theme.sizes.controlHeight,
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: theme.radius.round,
    backgroundColor: theme.colors.surfaceMuted,
  },
  searchPromptText: {
    marginLeft: 8,
    color: "#777",
    fontSize: theme.typography.body,
  },
  filterSection: {
    marginBottom: 8,
    paddingVertical: 8,
    backgroundColor: "#FFFFFF",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  filterRow: {
    marginBottom: 12,
    paddingHorizontal: 16,
  },
  filterLabel: {
    marginBottom: 8,
    color: "#333",
    fontSize: 14,
    fontWeight: "600",
  },
  scrollableRow: {
    flexDirection: "row",
  },
  filterButton: {
    flexDirection: "row",
    alignItems: "center",
    marginRight: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: "#DDD",
    borderRadius: 16,
  },
  filterText: {
    color: "#555",
    fontSize: 14,
  },
  activeFilter: {
    borderColor: "#4B79E4",
    backgroundColor: "#4B79E4",
  },
  activeFilterText: {
    color: "#FFFFFF",
  },
  checkIcon: {
    marginRight: 4,
  },
  letterGrid: {
    flexDirection: "row",
  },
  letterButton: {
    width: 32,
    height: 32,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 8,
    borderRadius: 16,
    backgroundColor: "#F0F0F0",
  },
  activeLetterButton: {
    backgroundColor: "#4B79E4",
  },
  letterText: {
    color: "#555",
    fontSize: 14,
    fontWeight: "600",
  },
  activeLetterText: {
    color: "#FFFFFF",
  },
  activeFiltersRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 4,
    borderTopWidth: 1,
    borderTopColor: "#EFEFEF",
  },
  filterSummary: {
    flexDirection: "row",
    alignItems: "center",
  },
  activeFiltersText: {
    marginLeft: 4,
    color: "#666",
    fontSize: 12,
  },
  clearFiltersButton: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 4,
    backgroundColor: "#F0F0F0",
  },
  clearFiltersText: {
    color: "#555",
    fontSize: 12,
  },
  wordList: {
    flex: 1,
    backgroundColor: "#F5F5F7",
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  emptyContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 48,
  },
  emptyText: {
    marginTop: 12,
    marginBottom: 16,
    color: "#888",
    fontSize: 16,
  },
  resetButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: "#4B79E4",
  },
  resetButtonText: {
    color: "#FFFFFF",
    fontSize: 14,
  },
  loadingContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  loadingText: {
    marginTop: 12,
    color: "#666",
    fontSize: 16,
  },
  actionError: {
    paddingHorizontal: theme.spacing.large,
    paddingVertical: theme.spacing.small,
    color: theme.colors.error,
    fontSize: theme.typography.small,
  },
  loadErrorContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: theme.spacing.xlarge,
  },
  loadErrorText: {
    color: theme.colors.error,
    fontSize: theme.typography.body,
    textAlign: "center",
  },
  retryButton: {
    minHeight: theme.sizes.touchTarget,
    justifyContent: "center",
    marginTop: theme.spacing.large,
    paddingHorizontal: theme.spacing.xlarge,
    borderRadius: theme.radius.medium,
    backgroundColor: theme.colors.primary,
  },
  retryButtonText: {
    color: theme.colors.white,
    fontSize: theme.typography.body,
    fontWeight: "600",
  },
});
