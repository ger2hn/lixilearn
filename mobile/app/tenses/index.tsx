import {
  SafeAreaView,
  Text,
  TouchableOpacity,
  View,
  ScrollView,
  StatusBar,
} from "react-native";
import { useMemo, useState } from "react";
import { Ionicons, MaterialIcons, Feather } from "@expo/vector-icons";
import Header from "@/components/ui/Header";
import { styles } from '@/components/tenses/tenses.styles';
import { tenses } from "@/data/tenses";
import { Href, router } from "expo-router";
import { grammarSearchNames, strings } from "@/constants/strings";
import { filterBySearch } from "@/utils/search";
import StyledTextInput from "@/components/ui/StyledTextInput";
import { theme } from "@/constants/theme";

const tenseVietnameseNames = grammarSearchNames.tenses as Record<string, string>;

export default function Tenses() {
  const [searchQuery, setSearchQuery] = useState("");
  const filteredTenses = useMemo(
    () =>
      filterBySearch(tenses, searchQuery, (tense) => {
        const id = tense.link.split("/").pop() ?? "";
        return [tense.title, tenseVietnameseNames[id] ?? ""];
      }),
    [searchQuery],
  );
  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFF" />
      {/* Header  */}
      <Header
        title={strings.tenses.listTitle}
        showBackButton={true}
      />

      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <View style={styles.searchBar}>
          <Ionicons name="search" size={20} color="#777" />
          <StyledTextInput
            frameStyle={styles.searchInputFrame}
            accessibilityLabel={strings.search.tensesPlaceholder}
            style={styles.searchPlaceholder}
            placeholder={strings.search.tensesPlaceholder}
            placeholderTextColor={theme.colors.placeholder}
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
          <Text style={styles.sectionTitle}>{strings.tenses.sectionBasic}</Text>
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
                <Text style={styles.boxTitle}>
                  {tenseVietnameseNames[tense.link.split("/").pop() ?? ""] ?? tense.title} ({tense.title})
                </Text>
                {index < 3 && (
                  <View style={styles.popularBadge}>
                    <Text style={styles.popularText}>{strings.tenses.popular}</Text>
                  </View>
                )}
              </View>
              <Text style={styles.boxSubTitle} numberOfLines={2}>
                {tense.use}
              </Text>

            </View>

            <MaterialIcons name="keyboard-arrow-right" size={24} color="#aaa" />
          </TouchableOpacity>
          );
        })}

          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
