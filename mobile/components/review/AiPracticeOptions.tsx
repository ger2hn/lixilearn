import { Text, TouchableOpacity, View } from "react-native";
import { reviewStyles as styles } from "@/components/review/reviewStyles";
import { strings } from "@/constants/strings";
import type {
  Lesson,
  PracticeGenerateGameType,
  PracticeGenerateSource,
} from "@/services/api";

interface AiPracticeOptionsProps {
  aiSource: PracticeGenerateSource;
  aiCount: number;
  aiGameTypes: PracticeGenerateGameType[];
  lessons: Lesson[];
  selectedLessonId: string;
  onChooseAiSource: (source: PracticeGenerateSource) => void;
  onChooseAiCount: (count: number) => void;
  onToggleAiGameType: (gameType: PracticeGenerateGameType) => void;
  onChooseLesson: (lessonId: string) => void;
}

const AI_SOURCE_OPTIONS: ReadonlyArray<{
  id: PracticeGenerateSource;
  label: string;
}> = [
  { id: "saved", label: strings.review.aiSourceSaved },
  { id: "weak", label: strings.review.aiSourceWeak },
  { id: "mixed", label: strings.review.aiSourceMixed },
  { id: "topic", label: strings.review.aiSourceTopic },
];

const AI_COUNT_OPTIONS = [3, 5, 8, 10] as const;

const AI_GAME_TYPE_OPTIONS: ReadonlyArray<{
  id: PracticeGenerateGameType;
  label: string;
}> = [
  { id: "multiple_choice", label: strings.review.modeMultipleChoice },
  { id: "fill_blank", label: strings.review.modeFillBlank },
  { id: "arrange_sentence", label: strings.review.modeArrangeSentence },
  { id: "reading", label: strings.review.modeReading },
];

export default function AiPracticeOptions({
  aiSource,
  aiCount,
  aiGameTypes,
  lessons,
  selectedLessonId,
  onChooseAiSource,
  onChooseAiCount,
  onToggleAiGameType,
  onChooseLesson,
}: AiPracticeOptionsProps) {
  return (
    <>
      <Text style={styles.hubSectionTitle}>{strings.review.aiSourceTitle}</Text>
      <View style={styles.chipRow}>
        {AI_SOURCE_OPTIONS.map((option) => (
          <TouchableOpacity
            key={option.id}
            accessibilityRole="button"
            accessibilityState={{ selected: aiSource === option.id }}
            style={[
              styles.chip,
              aiSource === option.id && styles.chipSelected,
            ]}
            onPress={() => onChooseAiSource(option.id)}
          >
            <Text
              style={[
                styles.chipText,
                aiSource === option.id && styles.chipTextSelected,
              ]}
            >
              {option.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {aiSource === "topic" ? (
        <>
          <Text style={styles.hubSectionTitle}>{strings.review.chooseLesson}</Text>
          {lessons.map((lesson) => (
            <TouchableOpacity
              key={lesson.id}
              accessibilityRole="button"
              accessibilityState={{ selected: selectedLessonId === lesson.id }}
              style={[
                styles.lessonOption,
                selectedLessonId === lesson.id && styles.lessonOptionSelected,
              ]}
              onPress={() => onChooseLesson(lesson.id)}
            >
              <Text style={styles.lessonOptionText}>
                {lesson.title ?? lesson.topic}
              </Text>
              <Text style={styles.helperText}>
                {strings.game.lessonLevel(lesson.level)}
              </Text>
            </TouchableOpacity>
          ))}
        </>
      ) : null}

      <Text style={styles.hubSectionTitle}>{strings.review.aiCountTitle}</Text>
      <View style={styles.chipRow}>
        {AI_COUNT_OPTIONS.map((count) => (
          <TouchableOpacity
            key={count}
            accessibilityRole="button"
            accessibilityState={{ selected: aiCount === count }}
            style={[styles.chip, aiCount === count && styles.chipSelected]}
            onPress={() => onChooseAiCount(count)}
          >
            <Text
              style={[
                styles.chipText,
                aiCount === count && styles.chipTextSelected,
              ]}
            >
              {count}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text style={styles.hubSectionTitle}>{strings.review.aiGameTypesTitle}</Text>
      <View style={styles.chipRow}>
        {AI_GAME_TYPE_OPTIONS.map((option) => {
          const selected = aiGameTypes.includes(option.id);
          return (
            <TouchableOpacity
              key={option.id}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              style={[styles.chip, selected && styles.chipSelected]}
              onPress={() => onToggleAiGameType(option.id)}
            >
              <Text
                style={[styles.chipText, selected && styles.chipTextSelected]}
              >
                {option.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </>
  );
}
