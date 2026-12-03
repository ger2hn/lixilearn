import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Image,
  SafeAreaView,
  StatusBar,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Header from "@/components/ui/Header";

// Message types
type MessageType = {
  id: string;
  text: string;
  isUser: boolean;
  timestamp: Date;
};

export default function ChatScreen() {
  const [messages, setMessages] = useState<MessageType[]>([
    {
      id: "1",
      text: "Xin chào! Mình là LixiLearn AI Mentor, trợ lý đồng hành cùng bạn học tiếng Anh. Bạn có thể hỏi mình về từ vựng, ngữ pháp hoặc luyện viết câu nhé!",
      isUser: false,
      timestamp: new Date(),
    },
  ]);
  const [inputText, setInputText] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const flatListRef = useRef<FlatList>(null);

  // Function to generate a unique ID
  const generateId = () => Math.random().toString(36).substring(2, 9);

  // Tạm thời trả thông báo chưa kết nối server (server sẽ làm proxy Gemini)
  const getMentorResponse = async (_userMessage: string) => {
    setIsLoading(true);
    try {
      return "Hiện tại trợ lý AI chưa kết nối server. Tính năng này sẽ hoạt động sau khi kết nối máy chủ LixiLearn.";
    } finally {
      setIsLoading(false);
    }
  };

  // Function to handle sending messages
  const handleSend = async () => {
    if (inputText.trim() === "") return;

    const userInput = inputText;

    // Add user message
    const userMessage = {
      id: generateId(),
      text: userInput,
      isUser: true,
      timestamp: new Date(),
    };

    setMessages((prevMessages) => [...prevMessages, userMessage]);
    setInputText("");

    // Get bot response
    const botResponse = await getMentorResponse(userInput);

    // Add bot message
    const botMessage = {
      id: generateId(),
      text: botResponse,
      isUser: false,
      timestamp: new Date(),
    };

    setMessages((prevMessages) => [...prevMessages, botMessage]);
  };

  // Scroll to bottom when messages change
  useEffect(() => {
    if (flatListRef.current && messages.length > 0) {
      flatListRef.current.scrollToEnd({ animated: true });
    }
  }, [messages]);

  // Function to format timestamp
  const formatTime = (date: Date) => {
    return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  };

  // Render chat message
  const renderMessage = ({ item }: { item: MessageType }) => (
    <View
      style={
        item.isUser ? styles.userMessageContainer : styles.botMessageContainer
      }
    >
      {!item.isUser && (
        <View style={styles.avatarContainer}>
          <Image
            source={require("@/assets/images/lixi-ai.png")}
            resizeMode="cover"
            style={styles.avatar}
          />
        </View>
      )}
      <View
        style={[
          styles.messageBubble,
          item.isUser ? styles.userBubble : styles.botBubble,
        ]}
      >
        <Text
          style={item.isUser ? styles.userMessageText : styles.botMessageText}
        >
          {item.text}
        </Text>
        <Text
          style={[
            styles.timestamp,
            item.isUser ? styles.userTimestamp : styles.botTimestamp,
          ]}
        >
          {formatTime(item.timestamp)}
        </Text>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" />
      <Header title="LixiLearn AI🤖" />

      <View style={styles.container}>
        <FlatList
          ref={flatListRef}
          data={messages}
          renderItem={renderMessage}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.messagesList}
        />

        {/* Typing indicator */}
        {isLoading && (
          <View style={styles.typingIndicator}>
            <Text style={styles.typingText}>Lixi AI đang nhập...</Text>
            <ActivityIndicator size="small" color="#6b7280" />
          </View>
        )}

        {/* Input area */}
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          keyboardVerticalOffset={100}
          style={styles.inputContainer}
        >
          <View style={styles.inputWrapper}>
            <TouchableOpacity style={styles.attachButton}>
              <Ionicons name="add-circle-outline" size={24} color="#4B79E4" />
            </TouchableOpacity>

            <TextInput
              style={styles.input}
              value={inputText}
              onChangeText={setInputText}
              placeholder="Nhập tin nhắn... )_"
              placeholderTextColor="#9ca3af"
              multiline
              maxLength={500}
            />

            <TouchableOpacity
              style={[
                styles.sendButton,
                !inputText.trim() && styles.sendButtonDisabled,
              ]}
              onPress={handleSend}
              disabled={!inputText.trim()}
            >
              <Ionicons
                name="send"
                size={20}
                color={inputText.trim() ? "#ffffff" : "#a1a1aa"}
              />
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#f9fafb",
  },
  container: {
    flex: 1,
    backgroundColor: "#f9fafb",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#e5e7eb",
    backgroundColor: "#ffffff",
  },
  backButton: {
    padding: 4,
  },
  headerTitleContainer: {
    flex: 1,
    marginLeft: 12,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#111827",
  },
  headerSubtitle: {
    fontSize: 12,
    color: "#10b981",
  },
  menuButton: {
    padding: 4,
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
  avatarText: {
    color: "#ffffff",
    fontWeight: "bold",
    fontSize: 14,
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
