import { useCallback, useEffect, useMemo, useState } from "react";
import { ActivityIndicator, ScrollView, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import Header from "@/components/ui/Header";
import { strings } from "@/constants/strings";
import { theme } from "@/constants/theme";
import { api, type Lesson, type PracticeLevelProgress } from "@/services/api";
import { LOCAL_VOCABULARY_LESSON_ID } from "@/data/vocabularyQuestions";
import { practiceTopicStyles as styles } from "./practiceTopicStyles";

function availableLevels(progress?: PracticeLevelProgress): number[] {
  const highest = progress ? progress.nextLevelAvailable ?? 4 : 1;
  return Array.from({ length: highest }, (_, index) => index + 1);
}

export default function PracticeTopicsScreen() {
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [progress, setProgress] = useState<PracticeLevelProgress[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const progressByTopic = useMemo(
    () => new Map(progress.map((item) => [item.topicId, item])),
    [progress],
  );

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [grammarLessons, topicProgress] = await Promise.all([
        api.getLessons({ skill: "grammar" }),
        api.getPracticeProgress(),
      ]);
      setLessons(grammarLessons);
      setProgress(topicProgress);
    } catch {
      setError(strings.practiceLevels.loadFailed);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const start = (skill: "vocabulary" | "grammar", lessonId: string, level: number) => {
    router.push({
      pathname: "/game",
      params: {
        skill,
        source: "level_path",
        lessonId,
        level: String(level),
        gameType: "multiple_choice",
      },
    });
  };

  const renderLevels = (topicId: string, skill: "vocabulary" | "grammar") => {
    const topicProgress = progressByTopic.get(topicId);
    return (
      <View style={styles.levels}>
        {availableLevels(topicProgress).map((level) => {
          const completed = topicProgress?.levelsCompleted.includes(level) ?? false;
          const score = topicProgress?.bestScorePerLevel[level];
          return (
            <TouchableOpacity
              key={level}
              accessibilityRole="button"
              style={[styles.levelButton, completed && styles.levelCompleted]}
              onPress={() => start(skill, topicId, level)}
            >
              <Text style={[styles.levelText, completed && styles.levelCompletedText]}>
                {strings.practiceLevels.level(level)}
              </Text>
              <Text style={[styles.levelMeta, completed && styles.levelCompletedText]}>
                {typeof score === "number"
                  ? strings.practiceLevels.bestScore(score)
                  : completed ? strings.practiceLevels.completed : strings.practiceLevels.notCompleted}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.screen}>
      <Header title={strings.practiceLevels.title} />
      {isLoading ? (
        <View style={styles.state}>
          <ActivityIndicator color={theme.colors.primary} />
          <Text style={styles.stateText}>{strings.common.loading}</Text>
        </View>
      ) : error ? (
        <View style={styles.state}>
          <Text accessibilityRole="alert" style={styles.error}>{error}</Text>
          <TouchableOpacity style={styles.retry} onPress={() => void load()}>
            <Text style={styles.retryText}>{strings.common.retry}</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.content}>
          <Text style={styles.description}>{strings.practiceLevels.description}</Text>
          <View style={styles.topicCard}>
            <Text style={styles.topicTitle}>{strings.practiceLevels.vocabularyTitle}</Text>
            {renderLevels(LOCAL_VOCABULARY_LESSON_ID, "vocabulary")}
          </View>
          <Text style={styles.sectionTitle}>{strings.practiceLevels.grammarTitle}</Text>
          {lessons.map((lesson) => (
            <View key={lesson.id} style={styles.topicCard}>
              <Text style={styles.topicTitle}>{lesson.title ?? lesson.topic}</Text>
              {renderLevels(lesson.id, "grammar")}
            </View>
          ))}
          {lessons.length === 0 ? (
            <Text style={styles.stateText}>{strings.practiceLevels.noTopics}</Text>
          ) : null}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}
