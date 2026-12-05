import {
  SafeAreaView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  ScrollView,
  Image,
  StatusBar,
} from "react-native";
import React, { useEffect, useMemo, useState } from "react";
import { Ionicons, MaterialIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useIsFocused } from "@react-navigation/native";
import { router } from "expo-router";
import Header from "@/components/ui/Header";
import { styles } from "@/components/grammar/grammar.styles";
import { grammarSearchNames, strings } from "@/constants/strings";
import { sentences } from "@/data/sentences";
import { tenses } from "@/data/tenses";
import {
  createGrammarBookmarkId,
  getGrammarBookmarks,
} from "@/services/grammar-bookmarks";
import { filterBySearch } from "@/utils/search";
import GrammarSearchResult from "@/components/grammar/GrammarSearchResult";
import type { GrammarSearchItem } from "@/components/grammar/GrammarSearchResult";

const tenseVietnameseNames = grammarSearchNames.tenses as Record<string, string>;
const sentenceVietnameseNames = grammarSearchNames.sentences as Record<
  string,
  string
>;

const grammarSearchItems: GrammarSearchItem[] = [
  ...tenses.map((tense) => {
    const id = tense.link.split("/").pop() ?? "";
    return {
      bookmarkId: createGrammarBookmarkId("tense", id),
      kind: "tense" as const,
      englishName: tense.title,
      vietnameseName: tenseVietnameseNames[id] ?? tense.title,
      link: tense.link,
    };
  }),
  ...sentences.map((sentence) => {
    const id = sentence.link.split("/").pop() ?? "";
    return {
      bookmarkId: createGrammarBookmarkId("sentence", id),
      kind: "sentence" as const,
      englishName: sentence.title,
      vietnameseName: sentenceVietnameseNames[id] ?? sentence.title,
      link: sentence.link,
    };
  }),
];

export default function Grammar(): React.ReactElement {
  const [searchQuery, setSearchQuery] = useState("");
  const [bookmarks, setBookmarks] = useState<string[]>([]);
  const [showBookmarks, setShowBookmarks] = useState(false);
  const [bookmarkLoadError, setBookmarkLoadError] = useState<string | null>(null);
  const isFocused = useIsFocused();
  const filteredItems = useMemo(
    () =>
      filterBySearch(grammarSearchItems, searchQuery, (item) => [
        item.englishName,
        item.vietnameseName,
      ]),
    [searchQuery],
  );
  const savedItems = useMemo(
    () => grammarSearchItems.filter((item) => bookmarks.includes(item.bookmarkId)),
    [bookmarks],
  );

  useEffect(() => {
    if (!isFocused) return;
    let isMounted = true;
    setBookmarkLoadError(null);
    void getGrammarBookmarks()
      .then((ids) => {
        if (isMounted) setBookmarks(ids);
      })
      .catch(() => {
        if (isMounted) {
          setBookmarkLoadError(strings.grammarBookmarks.loadError);
        }
      });
    return () => {
      isMounted = false;
    };
  }, [isFocused]);

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" />
      <Header
        title="Ngữ pháp"
        showBackButton={true}
      />

      <View style={styles.searchContainer}>
        <View style={styles.searchBar}>
          <Ionicons name="search" size={20} color="#777" />
          <TextInput
            accessibilityLabel={strings.search.grammarPlaceholder}
            style={styles.searchPlaceholder}
            placeholder={strings.search.grammarPlaceholder}
            value={searchQuery}
            onChangeText={setSearchQuery}
            returnKeyType="search"
          />
          {searchQuery.length > 0 ? (
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={strings.search.clear}
              onPress={() => setSearchQuery("")}
            >
              <Ionicons name="close-circle" size={20} color="#777" />
            </TouchableOpacity>
          ) : null}
        </View>
      </View>

      <ScrollView
        style={styles.grammarBox}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.savedSection}>
          <TouchableOpacity
            accessibilityRole="button"
            style={styles.savedHeader}
            onPress={() => setShowBookmarks((visible) => !visible)}
          >
            <Ionicons name="bookmark-outline" size={20} color="#4B79E4" />
            <Text style={styles.savedTitle}>
              {strings.grammarBookmarks.title} ({savedItems.length})
            </Text>
            <MaterialIcons
              name={showBookmarks ? "keyboard-arrow-up" : "keyboard-arrow-down"}
              size={24}
              color="#888"
            />
          </TouchableOpacity>
          {showBookmarks ? (
            bookmarkLoadError ? (
              <Text accessibilityRole="alert" style={styles.boxSubTitle}>
                {bookmarkLoadError}
              </Text>
            ) : savedItems.length > 0 ? (
              savedItems.map((item) => <GrammarSearchResult item={item} key={item.bookmarkId} />)
            ) : (
              <Text style={styles.boxSubTitle}>
                {strings.grammarBookmarks.empty}
              </Text>
            )
          ) : null}
        </View>
        {searchQuery.trim() ? (
          filteredItems.length > 0 ? (
            filteredItems.map((item) => <GrammarSearchResult item={item} key={item.bookmarkId} />)
          ) : (
            <View style={styles.emptySearch}>
              <Text style={styles.sectionTitle}>{strings.search.noResults}</Text>
              <TouchableOpacity
                accessibilityRole="button"
                onPress={() => setSearchQuery("")}
              >
                <Text style={styles.clearSearchText}>
                  {strings.search.clear}
                </Text>
              </TouchableOpacity>
            </View>
          )
        ) : (
          <>
        <Text style={styles.sectionTitle}>Các chủ đề cơ bản</Text>

        <TouchableOpacity
          accessibilityRole="button"
          style={styles.boxItem}
          onPress={() => router.push("/tenses")}
        >
          <View style={[styles.iconContainer, { backgroundColor: "#E5EDFF" }]}>
            <Image
              source={require("@/assets/images/topics/tenses.png")}
              style={{ width: 28, height: 28 }}
            />
          </View>
          <View style={styles.textContainer}>
            <Text style={styles.boxTitle}>Tenses (các thì cơ bản)</Text>
            <Text style={styles.boxSubTitle}>13 tenses in English</Text>
            <View style={styles.progressContainer}>
              <View style={styles.progressBar}>
                <View style={[styles.progressFill, { width: "75%" }]} />
              </View>
              <Text style={styles.progressText}>75%</Text>
            </View>
          </View>
          <MaterialIcons name="keyboard-arrow-right" size={24} color="#888" />
        </TouchableOpacity>

        <TouchableOpacity
          accessibilityRole="button"
          style={styles.boxItem}
          onPress={() => router.push("/sentences")}
        >
          <View style={[styles.iconContainer, { backgroundColor: "#FFE5E5" }]}>
            <Image
              source={require("@/assets/images/topics/sentences.png")}
              style={{ width: 28, height: 28 }}
            />
          </View>
          <View style={styles.textContainer}>
            <Text style={styles.boxTitle}>Sentences (Các loại câu)</Text>
            <Text style={styles.boxSubTitle}>Sentences in English</Text>
            <View style={styles.progressContainer}>
              <View style={styles.progressBar}>
                <View style={[styles.progressFill, { width: "40%" }]} />
              </View>
              <Text style={styles.progressText}>40%</Text>
            </View>
          </View>
          <MaterialIcons name="keyboard-arrow-right" size={24} color="#888" />
        </TouchableOpacity>

        <View style={styles.newGrammarSection}>
          <LinearGradient
            colors={["#FFF7E0", "#FFF0C8"]}
            style={styles.newGrammarContainer}
          >
            <View style={styles.newGrammarContent}>
              <MaterialIcons name="new-releases" size={24} color="#FF9800" />
              <Text style={styles.newGrammarTitle}>New Grammar Topics</Text>
              <Text style={styles.newGrammarSubtitle}>
                Explore our latest grammar lessons, updated weekly
              </Text>
            </View>
          </LinearGradient>
        </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
