import {
  SafeAreaView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  ScrollView,
  Image,
  StatusBar,
  Animated,
  DimensionValue,
} from "react-native";
import {useMemo, useState, useEffect} from "react";
import { Ionicons, MaterialIcons, Feather } from "@expo/vector-icons";
import Header from "@/components/ui/Header";
import { styles } from '@/components/tenses/tenses.styles';
import { LinearGradient } from "expo-linear-gradient";
import { tenses } from "@/data/tenses";
import { Href, router } from "expo-router";
import { grammarSearchNames, strings } from "@/constants/strings";
import { filterBySearch } from "@/utils/search";

const tenseVietnameseNames = grammarSearchNames.tenses as Record<string, string>;

export default function Tenses() {
  const [animatedValue] = useState(new Animated.Value(0));
  const [searchQuery, setSearchQuery] = useState("");
  const filteredTenses = useMemo(
    () =>
      filterBySearch(tenses, searchQuery, (tense) => {
        const id = tense.link.split("/").pop() ?? "";
        return [tense.title, tenseVietnameseNames[id] ?? ""];
      }),
    [searchQuery],
  );
  
      useEffect(() => {
          Animated.timing(animatedValue, {
              toValue: 1,
              duration: 800,
              useNativeDriver: true,
          }).start();
      }, []);
  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFF" />
      {/* Header  */}
      <Header
        title="English Tenses"
        showBackButton={true}
      />

      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <View style={styles.searchBar}>
          <Ionicons name="search" size={20} color="#777" />
          <TextInput
            accessibilityLabel={strings.search.tensesPlaceholder}
            style={styles.searchPlaceholder}
            placeholder={strings.search.tensesPlaceholder}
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
        contentContainerStyle={styles.scrollContent}
      >
        {searchQuery.trim() && filteredTenses.length === 0 ? (
          <View style={styles.emptySearch}>
            <Text style={styles.sectionTitle}>{strings.search.noResults}</Text>
            <TouchableOpacity
              accessibilityRole="button"
              onPress={() => setSearchQuery("")}
            >
              <Text style={styles.clearSearchText}>{strings.search.clear}</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Các thì cơ bản</Text>
        </View>

        {filteredTenses.map((tense) => {
          const index = tenses.indexOf(tense);
          return (
          <TouchableOpacity
            onPress={() => router.push(tense.link as Href)}
            key={tense.link}
            style={styles.boxItem}
          >
             <View style={[styles.iconContainer, { backgroundColor: tense.bgColor }]}>
             <Feather name={tense.icon as React.ComponentProps<typeof Feather>["name"]} size={22} color={tense.iconColor} />

             </View>

            <View style={styles.textContainer}>
              <View style={styles.titleRow}>
                <Text style={styles.boxTitle}>{tense.title}</Text>
                {index < 3 && (
                  <View style={styles.popularBadge}>
                    <Text style={styles.popularText}>Popular</Text>
                  </View>
                )}
              </View>
              <Text style={styles.boxSubTitle} numberOfLines={2}>
                {tense.use}
              </Text>

              <View style={styles.progressContainer}>
                <View style={styles.progressBar}>
                  <View
                    style={[
                      styles.progressFill,
                      { width: getProgressWidth(index) },
                    ]}
                  />
                </View>
                <Text style={styles.progressText}>{getProgress(index)}</Text>
              </View>
            </View>

            <MaterialIcons name="keyboard-arrow-right" size={24} color="#aaa" />
          </TouchableOpacity>
          );
        })}

        {/* New Grammar Section */}
        <View style={styles.newGrammarSection}>
          <LinearGradient
            colors={["#FFF7E0", "#FFF0C8"]}
            style={styles.newGrammarContainer}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            <View style={styles.newGrammarContent}>
              <View style={styles.newBadge}>
                <MaterialIcons name="new-releases" size={14} color="#FFF" />
                <Text style={styles.newBadgeText}>NEW</Text>
              </View>

              <Text style={styles.newGrammarTitle}>Master Advanced Tenses</Text>
              <Text style={styles.newGrammarSubtitle}>
                Our latest grammar lessons include perfect continuous forms and
                conditional tenses
              </Text>

            </View>

            <Image
              source={require("../../assets/images/grammar/tenses.png")}
              style={styles.newGrammarImage}
            />
          </LinearGradient>
        </View>

        {/* Practice Section */}
        <View style={styles.practiceSection}>
          <LinearGradient
            colors={["#E0F7FF", "#C8E8FF"]}
            style={styles.practiceContainer}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            <View style={styles.practiceContent}>
              <Text style={styles.practiceTitle}>Daily Practice</Text>
              <Text style={styles.practiceSubtitle}>
                Complete today's tense exercises to improve your skills
              </Text>

              <TouchableOpacity
                style={styles.practiceButton}
                onPress={() =>
                  router.push({ pathname: "/game", params: { skill: "grammar" } })
                }
              >
                <Text style={styles.practiceButtonText}>Start Practice</Text>
                <Feather
                  name="play"
                  size={14}
                  color="#4B79E4"
                  style={styles.practiceButtonIcon}
                />
              </TouchableOpacity>
            </View>

            <View style={styles.practiceStatsContainer}>
              <View style={styles.practiceStatItem}>
                <Text style={styles.practiceStatValue}>85%</Text>
                <Text style={styles.practiceStatLabel}>Accuracy</Text>
              </View>
              <View style={styles.practiceStatItem}>
                <Text style={styles.practiceStatValue}>12</Text>
                <Text style={styles.practiceStatLabel}>Day Streak</Text>
              </View>
            </View>
          </LinearGradient>
        </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function getProgress(index: number): string {
  const progress = ["75%", "60%", "90%", "40%", "25%", "85%", "10%"];
  return progress[index % progress.length];
}

function getProgressWidth(index: number): DimensionValue {
  const progress: DimensionValue[] = ["75%", "60%", "90%", "40%", "25%", "85%", "10%"];
  return progress[index % progress.length];
}
