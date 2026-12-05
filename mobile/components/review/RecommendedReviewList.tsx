import { StyleSheet, Text, View } from "react-native";
import { theme } from "@/constants/theme";
import type { VocabularyWord } from "@/types/vocabulary";

interface RecommendedReviewListProps {
  words: VocabularyWord[];
  isModelRanked: boolean;
  error: string | null;
}

export default function RecommendedReviewList({
  words,
  isModelRanked,
  error,
}: RecommendedReviewListProps) {
  if (words.length === 0) {
    return null;
  }

  const description = error
    ? "Gợi ý chưa tải được; đang dùng lịch ôn SRS."
    : isModelRanked
      ? "Đã xếp ưu tiên cho bạn."
      : "Đang theo lịch ôn SRS.";

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Nên ôn trước</Text>
      <Text style={styles.description}>{description}</Text>
      {words.map((word, index) => (
        <View key={word.id} style={styles.row}>
          <Text style={styles.rank}>{index + 1}</Text>
          <Text numberOfLines={1} style={styles.word}>
            {word.word}
          </Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: theme.spacing.large,
    padding: theme.spacing.medium,
    borderRadius: theme.radius.medium,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  title: {
    color: theme.colors.text,
    fontSize: theme.typography.subtitle,
    fontWeight: "700",
  },
  description: {
    marginTop: theme.spacing.xsmall,
    marginBottom: theme.spacing.small,
    color: theme.colors.textMuted,
    fontSize: theme.typography.small,
  },
  row: {
    minHeight: theme.sizes.touchTarget,
    flexDirection: "row",
    alignItems: "center",
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
  },
  rank: {
    width: theme.spacing.xlarge,
    color: theme.colors.primary,
    fontSize: theme.typography.body,
    fontWeight: "700",
  },
  word: {
    flex: 1,
    color: theme.colors.text,
    fontSize: theme.typography.body,
  },
});
