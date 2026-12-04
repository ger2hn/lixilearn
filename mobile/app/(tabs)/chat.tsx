import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Image,
  SafeAreaView,
  StatusBar,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Header from "@/components/ui/Header";
import { chatStyles as styles } from "@/components/chat/chatStyles";
import { api } from "@/services/api";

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
  const [sendError, setSendError] = useState<string | null>(null);
  const flatListRef = useRef<FlatList>(null);

  // Function to generate a unique ID
  const generateId = () => Math.random().toString(36).substring(2, 9);

  const getMentorResponse = async (userMessage: string) => {
    setIsLoading(true);
    try {
      const { reply } = await api.sendChat(userMessage);
      if (reply.toLowerCase().includes("not configured")) {
        return "Lixi AI chưa được cấu hình khóa dịch vụ. Bạn vẫn có thể tiếp tục học trong ứng dụng.";
      }
      return reply;
    } finally {
      setIsLoading(false);
    }
  };

  // Function to handle sending messages
  const handleSend = async () => {
    if (inputText.trim() === "" || isLoading) return;

    const userInput = inputText;
    setSendError(null);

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
    try {
      const botResponse = await getMentorResponse(userInput);
      setMessages((prevMessages) => [
        ...prevMessages,
        {
          id: generateId(),
          text: botResponse,
          isUser: false,
          timestamp: new Date(),
        },
      ]);
    } catch (error) {
      setSendError(
        error instanceof Error
          ? error.message
          : "Không gửi được tin nhắn. Vui lòng thử lại.",
      );
    }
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
        {sendError ? (
          <Text accessibilityRole="alert" style={styles.sendError}>
            Không gửi được tin nhắn: {sendError}
          </Text>
        ) : null}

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
              editable={!isLoading}
              placeholder="Nhập tin nhắn... )_"
              placeholderTextColor="#9ca3af"
              multiline
              maxLength={500}
            />

            <TouchableOpacity
              style={[
                styles.sendButton,
                (!inputText.trim() || isLoading) && styles.sendButtonDisabled,
              ]}
              onPress={handleSend}
              disabled={!inputText.trim() || isLoading}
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
