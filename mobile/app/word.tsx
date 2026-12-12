import React from "react";
import { useState } from "react";
import {
  Alert,
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  SafeAreaView,
} from "react-native";
import Header from "@/components/ui/Header";
import { Feather, Ionicons } from "@expo/vector-icons";
import { useRoute, RouteProp } from "@react-navigation/native";
import { playPronunciation } from "@/utils/playing-mp3";
import { StatusBar } from "expo-status-bar";
import { api } from "@/services/api";
import { strings } from "@/constants/strings";
import { theme } from "@/constants/theme";

// Type definitions
interface Example {
  cf: string;
  x: string;
}

interface Sense {
  definition: string;
  examples: Example[];
}

interface VocabularyWord {
  id: string;
  word: string;
  pos: string;
  phonetic: string;
  phonetic_text: string;
  phonetic_am: string;
  phonetic_am_text: string;
  senses: Sense[];
  status: string;
  starred: boolean;
}

type ParamList = {
  WordDetail: {
    word: VocabularyWord;
  };
};

export default function WordDetailScreen() {
  const route = useRoute<RouteProp<ParamList, "WordDetail">>();
  const { word } = route.params;
  const [isBookmarked, setIsBookmarked] = useState(word.starred);
  const [isSavingBookmark, setIsSavingBookmark] = useState(false);

  const toggleBookmark = async (): Promise<void> => {
    if (isSavingBookmark) return;
    const nextBookmarked = !isBookmarked;
    setIsSavingBookmark(true);
    setIsBookmarked(nextBookmarked);
    try {
      await api.updateWordBookmark(word.id, nextBookmarked);
    } catch (error) {
      setIsBookmarked(!nextBookmarked);
      Alert.alert(
        strings.word.cannotUpdateBookmark,
        error instanceof Error ? error.message : strings.word.retry,
      );
    } finally {
      setIsSavingBookmark(false);
    }
  };

  // Function to play pronunciation
  const handlePlayPronunciation = (type: string) => {
    const pronunciationFile = type === "uk" ? word.phonetic : word.phonetic_am;
    playPronunciation(pronunciationFile);
  };

  // Format the part of speech
  const formatPos = (pos: string) => {
    return pos.charAt(0).toUpperCase() + pos.slice(1);
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="dark" />
      
      {/* Header */}
     <Header
       title={strings.word.detail}
       showBackButton={true}
       rightIcon={
         <Ionicons
           name={isBookmarked ? "bookmark" : "bookmark-outline"}
           size={22}
           color={isBookmarked ? "#4B79E4" : "#333"}
         />
       }
       onRightPress={() => void toggleBookmark()}
     />
      
      <ScrollView style={styles.scrollContainer}>
        {/* Word header section */}
        <View style={styles.wordSection}>
          <Text style={styles.wordText}>{word.word}</Text>
          <Text style={styles.posLabel}>
            {strings.word.class}: {strings.vocabulary.partOfSpeechNames[word.pos] ?? formatPos(word.pos)} ({formatPos(word.pos)})
          </Text>
        </View>
        
        {/* Phonetic section */}
        <View style={styles.sectionContainer}>
          <Text style={styles.sectionTitle}>{strings.word.phonetic}</Text>
          <View style={styles.phoneticBox}>
            <View style={styles.phoneticRow}>
              <TouchableOpacity 
                style={styles.playButton} 
                onPress={() => handlePlayPronunciation("uk")}
              >
                <Ionicons name="volume-medium" size={22} color="#fff" />
              </TouchableOpacity>
              <Text style={styles.phoneticText}>{word.phonetic_text} ({strings.word.us})</Text>
            </View>
            
            <View style={styles.phoneticRow}>
              <TouchableOpacity 
                style={[styles.playButton, styles.playButtonRed]} 
                onPress={() => handlePlayPronunciation("us")}
              >
                <Ionicons name="volume-medium" size={22} color="#fff" />
              </TouchableOpacity>
              <Text style={styles.phoneticText}>{word.phonetic_am_text} ({strings.word.uk})</Text>
            </View>
          </View>
        </View>
        
        {/* Definition section */}
        <View style={styles.sectionContainer}>
          <Text style={styles.sectionTitle}>{strings.word.definition}</Text>
          
          {word.senses && word.senses.map((sense, index) => (
            <View key={index} style={styles.definitionBlock}>
              <Text style={styles.definitionNumber}>
                {index + 1}. {sense.definition}
              </Text>
              
              {sense.examples && sense.examples.length > 0 && (
                <View style={styles.examplesContainer}>
                  <Text style={styles.examplesLabel}>{strings.word.examples}</Text>
                  {sense.examples.map((example, exIndex) => (
                    <View key={exIndex} style={styles.exampleItem}>
                      <Text style={styles.exampleNumber}>{exIndex + 1}.</Text>
                      <Text style={styles.exampleText}>
                        {example.x}
                      </Text>
                    </View>
                  ))}
                </View>
              )}
            </View>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 15,
    height: 50,
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f0",
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: "600",
    color: "#333",
  },
  statusBadge: {
    fontSize: 14,
    color: "#fff",
    backgroundColor: "#4CAF50",
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  scrollContainer: {
    flex: 1,
    width: "100%",
    maxWidth: theme.layout.contentMaxWidth,
    alignSelf: "center",
    padding: 2,
  },
  wordSection: {
    paddingHorizontal: 18,
    paddingVertical: 20,
  },
  wordText: {
    fontSize: 22,
    fontWeight: "700",
    color: "#111",
    marginBottom: 10,
  },
  posLabel: {
    fontSize: 17,
    fontWeight: "600",
    color: "#444",
  },
  sectionContainer: {
    paddingHorizontal: 18,
    paddingVertical: 15,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: "600",
    color: "#444",
    marginBottom: 15,
  },
  phoneticBox: {
    backgroundColor: "#e4f0fa",
    borderRadius: 10,
    padding: 15,
  },
  phoneticRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  playButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#4CAF50",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 15,
  },
  playButtonRed: {
    backgroundColor: "#E57373",
  },
  phoneticText: {
    fontSize: 16,
    color: "#333",
  },
  definitionBlock: {
    marginBottom: 25,
  },
  definitionNumber: {
    fontSize: 16,
    color: "#333",
    lineHeight: 24,
    fontWeight: "500",
  },
  examplesContainer: {
    marginTop: 15,
  },
  examplesLabel: {
    fontSize: 15,
    color: "#555",
    fontWeight: "500",
    marginBottom: 10,
  },
  exampleItem: {
    flexDirection: "row",
    marginBottom: 10,
  },
  exampleNumber: {
    fontSize: 15,
    color: "#555",
    marginRight: 8,
    width: 20,
  },
  exampleText: {
    fontSize: 15,
    color: "#333",
    flex: 1,
    lineHeight: 22,
  },
  tabBar: {
    flexDirection: "row",
    height: 60,
    borderTopWidth: 1,
    borderTopColor: "#f0f0f0",
    backgroundColor: "#fff",
  },
  tabItem: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  tabIcon: {
    marginBottom: 4,
  },
  activeTabIcon: {
    backgroundColor: "#e6f0ff",
    borderRadius: 5,
    padding: 2,
  },
  tabText: {
    fontSize: 12,
    color: "#888",
  },
  activeTabText: {
    color: "#4B79E4",
    fontWeight: "500",
  },
});
