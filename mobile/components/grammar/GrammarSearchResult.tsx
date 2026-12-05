import React from "react";
import { Image, Text, TouchableOpacity, View } from "react-native";
import { Href, router } from "expo-router";
import { MaterialIcons } from "@expo/vector-icons";
import { strings } from "@/constants/strings";
import { styles } from "@/components/grammar/grammar.styles";

export type GrammarSearchItem = {
  bookmarkId: string;
  kind: "tense" | "sentence";
  englishName: string;
  vietnameseName: string;
  link: string;
};

type Props = {
  item: GrammarSearchItem;
};

export default function GrammarSearchResult({ item }: Props): React.ReactElement {
  return (
    <TouchableOpacity
      accessibilityRole="button"
      style={styles.boxItem}
      onPress={() => router.push(item.link as Href)}
    >
      <View
        style={[
          styles.iconContainer,
          { backgroundColor: item.kind === "tense" ? "#E5EDFF" : "#FFE5E5" },
        ]}
      >
        <Image
          source={
            item.kind === "tense"
              ? require("@/assets/images/topics/tenses.png")
              : require("@/assets/images/topics/sentences.png")
          }
          style={{ width: 28, height: 28 }}
        />
      </View>
      <View style={styles.textContainer}>
        <Text style={styles.boxTitle}>
          {item.vietnameseName} ({item.englishName})
        </Text>
        <Text style={styles.boxSubTitle}>
          {item.kind === "tense"
            ? strings.search.tenseCategory
            : strings.search.sentenceCategory}
        </Text>
      </View>
      <MaterialIcons name="keyboard-arrow-right" size={24} color="#888" />
    </TouchableOpacity>
  );
}
