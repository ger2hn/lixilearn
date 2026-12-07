import React, { useState, useEffect, useRef, useMemo } from "react";
import { router, type Href } from "expo-router";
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
import type { ChatRoadmapInput, RoadmapDraftResponse, UserProfile } from "@/services/api";
import RoadmapChatTools from "@/components/chat/RoadmapChatTools";
import RoadmapChatDraftCard from "@/components/chat/RoadmapChatDraftCard";
import { getAllVocabularyData } from "@/data/vocabulary";
import { buildVocabularyTopics } from "@/services/onboarding";
import { strings } from "@/constants/strings";

// Message types
type MessageType = {
  id: string;
  text: string;
  isUser: boolean;
  timestamp: Date;
  roadmapDraft?: RoadmapDraftResponse;
  roadmapSaved?: boolean;
  roadmapError?: string;
};

export default function ChatScreen() {
  const [messages, setMessages] = useState<MessageType[]>([
    {
      id: "1",
      text: strings.chat.welcome,
      isUser: false,
      timestamp: new Date(),
    },
  ]);
  const [inputText, setInputText] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [savingMessageId, setSavingMessageId] = useState<string | null>(null);
  const flatListRef = useRef<FlatList>(null);
  const vocabTopics = useMemo(() => buildVocabularyTopics(getAllVocabularyData().allWords), []);

  useEffect(() => { void api.getMe().then(setProfile).catch(() => setProfile(null)); }, []);

  // Function to generate a unique ID
  const generateId = () => Math.random().toString(36).substring(2, 9);

  const sendToMentor = async (userMessage: string, roadmap?: ChatRoadmapInput) => {
    if (isLoading || userMessage.trim() === "") return;
    setIsLoading(true);
    setSendError(null);
    setMessages((prevMessages) => [...prevMessages, {
      id: generateId(), text: userMessage, isUser: true, timestamp: new Date(),
    }]);
    try {
      const { reply, roadmapDraft } = await api.sendChat(userMessage, roadmap);
      if (reply.toLowerCase().includes("not configured")) {
        setMessages((prevMessages) => [...prevMessages, {
          id: generateId(), text: strings.chat.keyMissing, isUser: false, timestamp: new Date(),
        }]);
      } else {
        setMessages((prevMessages) => [...prevMessages, {
          id: generateId(), text: reply, isUser: false, timestamp: new Date(), roadmapDraft,
        }]);
      }
    } catch (error) {
      setSendError(error instanceof Error ? error.message : strings.chat.sendFailedFallback);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSend = async () => {
    if (inputText.trim() === "" || isLoading) return;
    const userInput = inputText;
    setInputText("");
    await sendToMentor(userInput);
  };

  const saveRoadmapDraft = async (message: MessageType) => {
    if (!message.roadmapDraft || savingMessageId) return;
    setSavingMessageId(message.id);
    try {
      await api.createRoadmap(message.roadmapDraft.draft);
      setMessages((current) => current.map((item) => item.id === message.id ? { ...item, roadmapSaved: true, roadmapError: undefined } : item));
    } catch (error) {
      setMessages((current) => current.map((item) => item.id === message.id ? { ...item, roadmapError: error instanceof Error ? error.message : strings.chat.roadmapSaveFailed } : item));
    } finally { setSavingMessageId(null); }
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
        {item.roadmapDraft ? (
          <RoadmapChatDraftCard
            response={item.roadmapDraft}
            saved={Boolean(item.roadmapSaved)}
            isSaving={savingMessageId === item.id}
            error={item.roadmapError}
            onSave={() => { void saveRoadmapDraft(item); }}
            onOpen={() => router.push("/roadmaps/index" as Href)}
          />
        ) : null}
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
      <Header title={strings.tabs.chat} />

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
            <Text style={styles.typingText}>{strings.chat.typing}</Text>
            <ActivityIndicator size="small" color="#6b7280" />
          </View>
        )}
        {sendError ? (
          <Text accessibilityRole="alert" style={styles.sendError}>
            {strings.chat.sendFailed(sendError)}
          </Text>
        ) : null}

        {/* Input area */}
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          keyboardVerticalOffset={100}
          style={styles.inputContainer}
        >
          <RoadmapChatTools profile={profile} vocabTopics={vocabTopics} isBusy={isLoading} onGenerate={(input) => { void sendToMentor(strings.chat.createRoadmapPrompt, input); }} />
          <View style={styles.inputWrapper}>
            <TextInput
              style={styles.input}
              value={inputText}
              onChangeText={setInputText}
              editable={!isLoading}
              placeholder={strings.chat.placeholder}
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
