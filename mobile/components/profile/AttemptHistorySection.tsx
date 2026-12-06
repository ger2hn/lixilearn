import { useMemo } from "react";
import { ActivityIndicator, Text, TouchableOpacity, View } from "react-native";
import { profileHistoryStyles as styles } from "@/components/profile/profileHistoryStyles";
import { strings } from "@/constants/strings";
import { theme } from "@/constants/theme";
import { getAllVocabularyData } from "@/data/vocabulary";
import type { AttemptHistoryItem, AttemptHistorySummary } from "@/services/api";
import {
  formatAccuracyPercent,
  formatLocalTime,
  formatResponseDuration,
  getHistoryContentText,
  getHistoryTypeLabel,
  groupHistoryByDate,
} from "@/utils/history-format";

interface AttemptHistorySectionProps {
  items: AttemptHistoryItem[];
  summary: AttemptHistorySummary;
  isLoading: boolean;
  isLoadingMore: boolean;
  error: string | null;
  loadMoreError: string | null;
  hasMore: boolean;
  onRetry: () => void;
  onLoadMore: () => void;
}

export default function AttemptHistorySection({
  items,
  summary,
  isLoading,
  isLoadingMore,
  error,
  loadMoreError,
  hasMore,
  onRetry,
  onLoadMore,
}: AttemptHistorySectionProps) {
  const wordsById = useMemo(
    () =>
      new Map(
        getAllVocabularyData().allWords.map((word) => [word.id, word.word]),
      ),
    [],
  );
  const dayGroups = useMemo(() => groupHistoryByDate(items), [items]);

  return (
    <View style={styles.section}>
      <Text style={styles.title}>{strings.profile.historyTitle}</Text>

      {isLoading && items.length === 0 ? (
        <View style={styles.stateBox}>
          <ActivityIndicator color={theme.colors.primary} />
          <Text style={styles.stateText}>{strings.profile.historyLoading}</Text>
        </View>
      ) : error && items.length === 0 ? (
        <View style={styles.stateBox}>
          <Text accessibilityRole="alert" style={styles.errorText}>
            {error}
          </Text>
          <TouchableOpacity
            accessibilityRole="button"
            style={styles.actionButton}
            onPress={onRetry}
          >
            <Text style={styles.actionButtonText}>{strings.common.retry}</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <>
          <View style={styles.summaryCard}>
            <View style={styles.summaryItem}>
              <Text style={styles.summaryValue}>{summary.attemptCount}</Text>
              <Text style={styles.summaryLabel}>
                {strings.profile.historySummaryAttempts}
              </Text>
            </View>
            <View style={styles.summaryItem}>
              <Text style={styles.summaryValue}>
                {formatAccuracyPercent(summary)}
              </Text>
              <Text style={styles.summaryLabel}>
                {strings.profile.historySummaryAccuracy}
              </Text>
            </View>
          </View>

          {items.length === 0 ? (
            <Text style={styles.stateText}>{strings.profile.emptyHistory}</Text>
          ) : (
            dayGroups.map((group) => (
              <View key={group.dateKey}>
                <Text style={styles.dayHeading}>{group.displayDate}</Text>
                {group.items.map((item) => (
                  <View key={item.attemptId} style={styles.rowCard}>
                    <View style={styles.rowTop}>
                      <View style={styles.badgesLeft}>
                        <View style={styles.typeBadge}>
                          <Text style={styles.typeBadgeText}>
                            {getHistoryTypeLabel(item)}
                          </Text>
                        </View>
                        {item.itemSource === "ai" ? (
                          <View style={styles.aiBadge}>
                            <Text style={styles.aiBadgeText}>
                              {strings.profile.historyAiTag}
                            </Text>
                          </View>
                        ) : null}
                      </View>
                      <Text
                        style={
                          item.correct
                            ? styles.statusCorrect
                            : styles.statusIncorrect
                        }
                      >
                        {item.correct
                          ? strings.profile.historyCorrect
                          : strings.profile.historyIncorrect}
                      </Text>
                    </View>
                    <Text style={styles.contentText} numberOfLines={2}>
                      {getHistoryContentText(item, wordsById)}
                    </Text>
                    <Text style={styles.metaText}>
                      {formatLocalTime(item.createdAt)} ·{" "}
                      {formatResponseDuration(item.responseTimeMs)}
                    </Text>
                  </View>
                ))}
              </View>
            ))
          )}

          {isLoadingMore ? (
            <View style={styles.stateBox}>
              <ActivityIndicator color={theme.colors.primary} />
              <Text style={styles.stateText}>
                {strings.profile.historyLoadingMore}
              </Text>
            </View>
          ) : loadMoreError ? (
            <View style={styles.stateBox}>
              <Text accessibilityRole="alert" style={styles.errorText}>
                {loadMoreError}
              </Text>
              <TouchableOpacity
                accessibilityRole="button"
                style={styles.actionButton}
                onPress={onLoadMore}
              >
                <Text style={styles.actionButtonText}>
                  {strings.common.retry}
                </Text>
              </TouchableOpacity>
            </View>
          ) : hasMore ? (
            <TouchableOpacity
              accessibilityRole="button"
              style={styles.actionButton}
              onPress={onLoadMore}
            >
              <Text style={styles.actionButtonText}>
                {strings.profile.historyLoadMore}
              </Text>
            </TouchableOpacity>
          ) : null}
        </>
      )}
    </View>
  );
}
