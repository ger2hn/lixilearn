import React, { useState, useEffect, useRef, useMemo } from "react";
import { router } from "expo-router";
import {
  View,
  Text,
  TouchableOpacity,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Image,
  StatusBar,
  TextInput,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import Header from "@/components/ui/Header";
import { chatStyles as styles } from "@/components/chat/chatStyles";
import { api, isMockMode } from "@/services/api";
import type { ChatRoadmapInput, UserProfile } from "@/services/api";
import RoadmapChatTools from "@/components/chat/RoadmapChatTools";
import RoadmapChatDraftCard from "@/components/chat/RoadmapChatDraftCard";
import { getAllVocabularyData } from "@/data/vocabulary";
import { buildVocabularyTopics } from "@/services/onboarding";
import { strings } from "@/constants/strings";
import { getFirebaseAuth } from "@/services/firebase";
import { clearChatHistory, createWelcomeMessage, getCachedChatHistory, isChatHistorySynced, loadChatHistory, saveChatHistory, setChatHistorySynced, type ChatHistoryMessage } from "@/services/chat-history";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import { theme } from "@/constants/theme";
import FocusedInputFrame from "@/components/ui/FocusedInputFrame";

type MessageType = ChatHistoryMessage;

export default function ChatScreen() {
  const chatUid = isMockMode ? "mock-user" : getFirebaseAuth().currentUser?.uid ?? "signed-out";
  const [messages, setMessages] = useState<MessageType[]>(() => getCachedChatHistory(chatUid) ?? [createWelcomeMessage()]);
  const [historyReady, setHistoryReady] = useState(false);
  const historyOwnerRef = useRef<string | null>(null);
  const [inputText, setInputText] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const [chatSynced, setChatSynced] = useState(false);
  const [confirmingClear, setConfirmingClear] = useState(false);
  const [pendingClear, setPendingClear] = useState<(() => Promise<void>) | null>(null);
  const [historyNotice, setHistoryNotice] = useState<string | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [savingMessageId, setSavingMessageId] = useState<string | null>(null);
  const flatListRef = useRef<FlatList>(null);
  const vocabTopics = useMemo(() => buildVocabularyTopics(getAllVocabularyData().allWords), []);
  const visibleMessages = historyOwnerRef.current === chatUid ? messages : [createWelcomeMessage()];

  useEffect(() => {
    let mounted = true;
    historyOwnerRef.current = null;
    setHistoryReady(false);
    setMessages(getCachedChatHistory(chatUid) ?? [createWelcomeMessage()]);
    void loadChatHistory(chatUid).then((history) => {
      if (mounted) {
        setMessages(history);
        setChatSynced(isChatHistorySynced(chatUid));
        historyOwnerRef.current = chatUid;
        setChatSynced(false);
        setHistoryReady(true);
      }
    }).catch(() => {
      if (mounted) {
        historyOwnerRef.current = chatUid;
        setHistoryReady(true);
      }
    });
    return () => { mounted = false; };
  }, [chatUid]);

  useEffect(() => {
    if (historyReady && historyOwnerRef.current === chatUid) void saveChatHistory(chatUid, messages).catch(() => undefined);
  }, [chatUid, historyReady, messages]);

  useEffect(() => { void api.getMe().then(setProfile).catch(() => setProfile(null)); }, [chatUid]);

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
      try {
        const history = await api.getServerChatHistory();
        if (history.length) setMessages(history.map((item) => ({ id: item.id, text: item.text, isUser: item.role === "user", timestamp: new Date(item.createdAt), ...(item.roadmapDraft ? { roadmapDraft: item.roadmapDraft } : {}) })));
        setChatHistorySynced(chatUid, true);
        setChatSynced(true);
      } catch {
        // Keep the local conversation when history refresh cannot reach the server.
      }
    } catch (error) {
      setChatHistorySynced(chatUid, false);
      setChatSynced(false);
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

  const confirmDeleteHistory = () => {
    const remove = async () => {
      const previous = messages;
      const welcome = [createWelcomeMessage()];
      setMessages(welcome);
      setHistoryNotice(null);
      try {
        await clearChatHistory(chatUid);
        setChatSynced(true);
        await saveChatHistory(chatUid, welcome);
        setHistoryNotice(strings.chat.deleteHistorySucceeded);
      } catch {
        setMessages(previous);
        setChatSynced(false);
        setChatHistorySynced(chatUid, false);
        await saveChatHistory(chatUid, previous);
        setHistoryNotice(strings.chat.deleteHistoryFailed);
      }
    };
    setPendingClear(() => remove);
    setConfirmingClear(true);
  };

  const retryChatSync = async () => {
    try {
      const history = await loadChatHistory(chatUid);
      setMessages(history);
      setChatSynced(isChatHistorySynced(chatUid));
    } catch {
      setChatSynced(false);
    }
  };

  const saveRoadmapDraft = async (message: MessageType) => {
    if (!message.roadmapDraft || savingMessageId) return;
    setSavingMessageId(message.id);
    try {
      await api.createRoadmap(message.roadmapDraft.draft);
      setMessages((current) => current.map((item) => item.id === message.id ? { ...item, roadmapSaved: true, roadmapError: undefined } : item));
    } catch {
      setMessages((current) => current.map((item) => item.id === message.id ? { ...item, roadmapError: strings.chat.roadmapSaveFailed } : item));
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
            onOpen={() => router.push("/roadmaps")}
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
    <SafeAreaView edges={["top", "left", "right"]} style={styles.safeArea}>
      <StatusBar barStyle="dark-content" />
      <Header title={strings.tabs.chat} />
      {!chatSynced ? <TouchableOpacity accessibilityRole="button" onPress={() => void retryChatSync()} style={styles.deleteHistoryButton}><Text style={styles.chatSyncStatus}>Chưa đồng bộ · Thử lại</Text></TouchableOpacity> : null}
      <TouchableOpacity accessibilityRole="button" onPress={confirmDeleteHistory} style={styles.deleteHistoryButton}>
        <Text style={styles.deleteHistoryText}>Xóa lịch sử</Text>
      </TouchableOpacity>

      {historyNotice ? <Text style={styles.chatSyncStatus}>{historyNotice}</Text> : null}
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={Platform.OS === "android" ? 0 : 100}
        style={styles.container}
      >
        <FlatList
          ref={flatListRef}
          data={visibleMessages}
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
        <View style={styles.inputContainer}>
          <RoadmapChatTools profile={profile} vocabTopics={vocabTopics} isBusy={isLoading} onGenerate={(input) => { void sendToMentor(strings.chat.createRoadmapPrompt, input); }} />
          <FocusedInputFrame style={styles.inputWrapper}>
            {({ onFocus, onBlur }) => <>
            <TextInput
              style={styles.input}
              onFocus={onFocus}
              onBlur={onBlur}
              value={inputText}
              onChangeText={setInputText}
              editable={!isLoading}
              placeholder={strings.chat.placeholder}
              placeholderTextColor={theme.colors.placeholder}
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
            </>}
          </FocusedInputFrame>
        </View>
      </KeyboardAvoidingView>
      <ConfirmDialog
        visible={confirmingClear}
        title={strings.chat.deleteHistoryTitle}
        message={strings.chat.deleteHistoryMessage}
        confirmLabel={strings.roadmaps.delete}
        cancelLabel={strings.common.cancel}
        onCancel={() => { setConfirmingClear(false); setPendingClear(null); }}
        onConfirm={() => {
          const action = pendingClear;
          setConfirmingClear(false);
          setPendingClear(null);
          if (action) void action();
        }}
      />
    </SafeAreaView>
  );
}
