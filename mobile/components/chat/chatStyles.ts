import { StyleSheet } from "react-native";

export const chatStyles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#f9fafb",
  },
  container: {
    flex: 1,
    backgroundColor: "#f9fafb",
  },
  messagesList: {
    padding: 16,
    paddingBottom: 24,
  },
  userMessageContainer: {
    flexDirection: "row",
    justifyContent: "flex-end",
    marginBottom: 12,
  },
  botMessageContainer: {
    flexDirection: "row",
    marginBottom: 12,
  },
  avatarContainer: {
    marginRight: 8,
    alignSelf: "flex-end",
  },
  avatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#4B79E4",
    justifyContent: "center",
    alignItems: "center",
  },
  messageBubble: {
    maxWidth: "75%",
    padding: 12,
    borderRadius: 16,
    elevation: 1,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  userBubble: {
    backgroundColor: "#4B79E4",
    borderBottomRightRadius: 4,
  },
  botBubble: {
    backgroundColor: "#ffffff",
    borderBottomLeftRadius: 4,
  },
  userMessageText: {
    color: "#ffffff",
    fontSize: 16,
  },
  botMessageText: {
    color: "#1f2937",
    fontSize: 16,
  },
  timestamp: {
    fontSize: 10,
    alignSelf: "flex-end",
    marginTop: 4,
  },
  userTimestamp: {
    color: "rgba(255, 255, 255, 0.7)",
  },
  botTimestamp: {
    color: "rgba(31, 41, 55, 0.5)",
  },
  typingIndicator: {
    flexDirection: "row",
    alignItems: "center",
    padding: 8,
    marginLeft: 16,
    marginBottom: 8,
  },
  typingText: {
    fontSize: 12,
    color: "#6b7280",
    marginRight: 8,
  },
  sendError: {
    color: "#b91c1c",
    fontSize: 13,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  inputContainer: {
    borderTopWidth: 1,
    borderTopColor: "#e5e7eb",
    padding: 8,
    marginBottom: 80,
    backgroundColor: "#ffffff",
  },
  inputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#f3f4f6",
    borderRadius: 24,
    paddingHorizontal: 12,
    paddingVertical: 14,
  },
  attachButton: {
    padding: 4,
  },
  input: {
    flex: 1,
    fontSize: 16,
    color: "#1f2937",
    maxHeight: 120,
    paddingHorizontal: 12,
  },
  sendButton: {
    backgroundColor: "#4B79E4",
    borderRadius: 20,
    width: 32,
    height: 32,
    justifyContent: "center",
    alignItems: "center",
  },
  sendButtonDisabled: {
    backgroundColor: "#e5e7eb",
  },
});
