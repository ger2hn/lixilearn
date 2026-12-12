import { StyleSheet } from 'react-native';
import { theme } from "@/constants/theme";
import { commonStyles } from "@/components/ui/commonStyles";

export const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#F5F5F5",
  },
  starButton: {
    flexDirection: "row",
    alignItems: "center",
  },
  iconContainer: {
    width: 44,
    height: 44,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 16,
  },
  premiumBadge: {
    width: 22,
    height: 22,
    borderRadius: 11,
    justifyContent: "center",
    alignItems: "center",
  },
  premiumText: {
    marginLeft: 6,
    color: "#FF9800",
    fontWeight: "600",
    fontSize: 14,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#333",
  },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#F5F5F5",
    justifyContent: "center",
    alignItems: "center",
  },
  searchContainer: {
    width: "100%",
    maxWidth: theme.layout.listMaxWidth,
    alignSelf: "center",
    paddingHorizontal: theme.spacing.large,
    paddingVertical: theme.spacing.small,
  },
  searchBar: {
    ...commonStyles.searchField,
  },
  searchPlaceholder: commonStyles.searchInput,
  searchInputFrame: commonStyles.searchInputFrame,
  savedSection: {
    marginBottom: 8,
  },
  savedHeader: {
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  savedTitle: {
    flex: 1,
    color: "#333",
    fontSize: 16,
    fontWeight: "600",
  },
  emptySearch: {
    alignItems: "center",
    paddingVertical: 24,
  },
  clearSearchText: {
    color: "#4B79E4",
    fontSize: 14,
    fontWeight: "600",
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#333",
    marginBottom: 16,
    marginTop: 8,
  },
  grammarBox: {
    paddingHorizontal: 20,
    paddingTop: 10,
    width: "100%",
    maxWidth: theme.layout.listMaxWidth,
    alignSelf: "center",
  },
  boxItem: {
    width: "100%",
    marginBottom: 16,
    backgroundColor: "#FFFFFF",
    padding: 16,
    borderRadius: 16,
    flexDirection: "row",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 2,
  },
  iconBackground: {
    width: 56,
    height: 56,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
  },
  featherIcon: {
    alignSelf: "center",
  },
  textContainer: {
    flex: 1,
    marginLeft: 16,
  },
  boxTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
    marginBottom: 4,
  },
  boxSubTitle: {
    color: "#777",
    fontSize: 13,
    marginBottom: 8,
  },
  boxIcon: {
    width: 28,
    height: 28,
    tintColor: "#FFFFFF",
  },
});
