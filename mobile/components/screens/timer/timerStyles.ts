import { Platform, StyleSheet, type ImageStyle, type TextStyle, type ViewStyle } from "react-native";
import { theme } from "@/constants/theme";
import { commonStyles } from "@/components/ui/commonStyles";

interface StylesProps {
  container: ViewStyle;
  screenScroll: ViewStyle;
  screenScrollContent: ViewStyle;
  header: ViewStyle;
  title: TextStyle;
  mascot: ImageStyle;
  streakContainer: ViewStyle;
  streakInfo: ViewStyle;
  streakText: TextStyle;
  streakLabel: TextStyle;
  completeButton: ViewStyle;
  completeButtonText: TextStyle;
  weeklyProgress: ViewStyle;
  sectionTitle: TextStyle;
  progressContainer: ViewStyle;
  progressDay: ViewStyle;
  progressBarContainer: ViewStyle;
  progressBar: ViewStyle;
  progressDayText: TextStyle;
  remindersSection: ViewStyle;
  remindersContainer: ViewStyle;
  remindersList: ViewStyle;
  emptyContainer: ViewStyle;
  emptyImage: ImageStyle;
  emptyText: TextStyle;
  reminderItem: ViewStyle;
  reminderInfo: ViewStyle;
  reminderTimeContainer: ViewStyle;
  reminderTime: TextStyle;
  reminderDetails: ViewStyle;
  categoryTag: ViewStyle;
  categoryText: TextStyle;
  daysContainer: ViewStyle;
  dayIndicator: TextStyle;
  reminderActions: ViewStyle;
  deleteButton: ViewStyle;
  addButton: ViewStyle;
  modalContainer: ViewStyle;
  modalContent: ViewStyle;
  modalHeader: ViewStyle;
  modalTitle: TextStyle;
  modalScroll: ViewStyle;
  fieldContainer: ViewStyle;
  fieldLabel: TextStyle;
  timePickerButton: ViewStyle;
  timePickerText: TextStyle;
  daysSelection: ViewStyle;
  dayBadge: ViewStyle;
  dayBadgeSelected: ViewStyle;
  dayBadgeText: TextStyle;
  dayBadgeTextSelected: TextStyle;
  daysSelected: TextStyle;
  categoriesContainer: ViewStyle;
  categoryBadge: ViewStyle;
  categorySelected: ViewStyle;
  categoryBadgeText: TextStyle;
  categorySelectedText: TextStyle;
  saveButton: ViewStyle;
  saveButtonText: TextStyle;
}

const styles = StyleSheet.create<StylesProps>({
  container: {
    flex: 1,
    width: "100%",
    maxWidth: theme.layout.listMaxWidth,
    alignSelf: "center",
    backgroundColor: "#F9F9F9",
    paddingTop: Platform.OS === "ios" ? 60 : 30,
  },
  screenScroll: { flex: 1 },
  screenScrollContent: { ...commonStyles.listContent, paddingBottom: theme.spacing.xxlarge },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#1CB0F6",
  },
  mascot: {
    width: 60,
    height: 60,
  },
  streakContainer: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 16,
    margin: 16,
    marginTop: 0,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  streakInfo: {
    flexDirection: "row",
    alignItems: "center",
  },
  streakText: {
    fontSize: 22,
    fontWeight: "bold",
    color: "#333",
    marginLeft: 8,
  },
  streakLabel: {
    fontSize: 16,
    color: "#777",
    marginLeft: 4,
  },
  completeButton: {
    backgroundColor: "#58CC02",
    minHeight: theme.sizes.touchTarget,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16,
    borderRadius: 8,
  },
  completeButtonText: {
    color: "#FFFFFF",
    fontWeight: "600",
    textAlign: "center",
  },
  weeklyProgress: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 16,
    margin: 16,
    marginTop: 0,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#333",
    marginBottom: 16,
  },
  progressContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    height: 120,
    marginTop: 10,
  },
  progressDay: {
    alignItems: "center",
    width: "13%",
  },
  progressBarContainer: {
    height: 100,
    width: 10,
    backgroundColor: "#E5E5EA",
    borderRadius: 5,
    overflow: "hidden",
    justifyContent: "flex-end",
  },
  progressBar: {
    width: "100%",
    backgroundColor: "#1CB0F6",
    borderRadius: 5,
  },
  progressDayText: {
    fontSize: 12,
    color: "#777",
    marginTop: 6,
  },
  remindersSection: {
    padding: theme.spacing.large,
  },
  remindersContainer: {
    flex: 1,
  },
  remindersList: {
    paddingBottom: 100,
  },
  emptyContainer: {
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
    marginTop: 40,
  },
  emptyImage: {
    width: 100,
    height: 100,
    marginBottom: 20,
  },
  emptyText: {
    textAlign: "center",
    fontSize: 16,
    color: "#777",
    lineHeight: 22,
  },
  reminderItem: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  reminderInfo: {
    flex: 1,
  },
  reminderTimeContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
  },
  reminderTime: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#333",
    marginLeft: 8,
  },
  reminderDetails: {
    flexDirection: "column",
    justifyContent: "flex-start",
    alignItems: "flex-start",
    flexWrap: "wrap",
  },
  categoryTag: {
    backgroundColor: "#1CB0F6",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
    marginRight: 20,
    marginBottom: 10,
  },
  categoryText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "600",
  },
  daysContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
  },
  dayIndicator: {
    fontSize: 12,
    color: "#777",
    marginRight: 4,
    backgroundColor: "#F2F2F7",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    overflow: "hidden",
    marginBottom: 4,
  },
  reminderActions: {
    flexDirection: "row",
    alignItems: "center",
  },
  deleteButton: {
    padding: 8,
    marginLeft: 12,
  },
  addButton: {
    position: "absolute",
    bottom: 90,
    right: 24,
    backgroundColor: "#58CC02",
    width: 60,
    height: 60,
    borderRadius: 32,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 5,
  },
  modalContainer: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(0,0,0,0.5)",
  },
  modalContent: {
    width: "100%",
    maxWidth: theme.layout.contentMaxWidth,
    alignSelf: "center",
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingVertical: 20,
    paddingHorizontal: 16,
    maxHeight: "80%",
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
    paddingHorizontal: 4,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#333",
  },
  modalScroll: {
    marginBottom: 20,
  },
  fieldContainer: {
    marginBottom: 24,
  },
  fieldLabel: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
    marginBottom: 12,
  },
  timePickerButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F2F2F7",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 10,
  },
  timePickerText: {
    fontSize: 18,
    marginLeft: 8,
    color: "#333",
  },
  daysSelection: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginBottom: 8,
  },
  dayBadge: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#F2F2F7",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 10,
    marginBottom: 10,
  },
  dayBadgeSelected: {
    backgroundColor: "#58CC02",
  },
  dayBadgeText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#777",
  },
  dayBadgeTextSelected: {
    color: "#FFFFFF",
  },
  daysSelected: {
    fontSize: 14,
    color: "#777",
    marginTop: 4,
  },
  categoriesContainer: {
    flexDirection: "row",
    marginBottom: 10,
  },
  categoryBadge: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: "#F2F2F7",
    marginRight: 10,
  },
  categorySelected: {
    backgroundColor: "#1CB0F6",
  },
  categoryBadgeText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#777",
  },
  categorySelectedText: {
    color: "#FFFFFF",
  },
  saveButton: {
    minHeight: theme.sizes.touchTarget,
    backgroundColor: "#58CC02",
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  saveButtonText: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "bold",
  },
});

export default styles;
