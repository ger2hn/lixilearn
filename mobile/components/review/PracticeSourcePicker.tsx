import { Text, TouchableOpacity, View } from "react-native";
import AiPracticeOptions from "@/components/review/AiPracticeOptions";
import { reviewStyles as styles } from "@/components/review/reviewStyles";
import { strings } from "@/constants/strings";
import type {
  Lesson,
  PracticeGenerateGameType,
  PracticeGenerateSource,
} from "@/services/api";

export type PracticeSource =
  | "due"
  | "saved_vocabulary"
  | "saved_grammar"
  | "grammar_lesson"
  | "random"
  | "ai_generate";
export type PracticeMode = "flashcard" | "multiple_choice" | "fill_blank" | "arrange_sentence";

interface PracticeSourcePickerProps {
  source: PracticeSource;
  mode: PracticeMode;
  lessons: Lesson[];
  savedGrammarLessons: Lesson[];
  selectedLessonId: string;
  aiSource: PracticeGenerateSource;
  aiCount: number;
  aiGameTypes: PracticeGenerateGameType[];
  onChooseSource: (source: PracticeSource) => void;
  onChooseMode: (mode: PracticeMode) => void;
  onChooseLesson: (lessonId: string) => void;
  onChooseAiSource: (source: PracticeGenerateSource) => void;
  onChooseAiCount: (count: number) => void;
  onToggleAiGameType: (gameType: PracticeGenerateGameType) => void;
}

const SOURCE_OPTIONS: ReadonlyArray<{ id: PracticeSource; label: string }> = [
  { id: "due", label: strings.review.sourceDueWords },
  { id: "saved_vocabulary", label: strings.review.sourceSavedWords },
  { id: "saved_grammar", label: strings.review.sourceSavedGrammar },
  { id: "grammar_lesson", label: strings.review.sourceGrammarLesson },
  { id: "random", label: strings.review.sourceRandom },
  { id: "ai_generate", label: strings.review.sourceAiGenerate },
];

const MODE_OPTIONS: ReadonlyArray<{ id: PracticeMode; label: string }> = [
  { id: "flashcard", label: strings.review.modeFlashcard },
  { id: "multiple_choice", label: strings.review.modeMultipleChoice },
  { id: "fill_blank", label: strings.review.modeFillBlank },
  { id: "arrange_sentence", label: strings.review.modeArrangeSentence },
];

export default function PracticeSourcePicker({
  source,
  mode,
  lessons,
  savedGrammarLessons,
  selectedLessonId,
  aiSource,
  aiCount,
  aiGameTypes,
  onChooseSource,
  onChooseMode,
  onChooseLesson,
  onChooseAiSource,
  onChooseAiCount,
  onToggleAiGameType,
}: PracticeSourcePickerProps) {
  const flashcardSource = source === "due" || source === "saved_vocabulary";
  return (
    <>
      <Text style={styles.hubSectionTitle}>{strings.review.practiceSourcesTitle}</Text>
      <View style={styles.sourceGrid}>
        {SOURCE_OPTIONS.map((option) => (
          <TouchableOpacity
            key={option.id}
            accessibilityRole="button"
            accessibilityState={{ selected: source === option.id }}
            style={[styles.sourceOption, source === option.id && styles.sourceOptionSelected]}
            onPress={() => onChooseSource(option.id)}
          >
            <Text style={styles.sourceOptionText}>{option.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {source === "ai_generate" ? (
        <AiPracticeOptions
          aiSource={aiSource}
          aiCount={aiCount}
          aiGameTypes={aiGameTypes}
          lessons={lessons}
          selectedLessonId={selectedLessonId}
          onChooseAiSource={onChooseAiSource}
          onChooseAiCount={onChooseAiCount}
          onToggleAiGameType={onToggleAiGameType}
          onChooseLesson={onChooseLesson}
        />
      ) : (
        <>
          {source === "grammar_lesson" || source === "saved_grammar" ? (
            <>
              <Text style={styles.hubSectionTitle}>{strings.review.chooseLesson}</Text>
              {(source === "saved_grammar" ? savedGrammarLessons : lessons).map((lesson) => (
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
                  <Text style={styles.lessonOptionText}>{lesson.title ?? lesson.topic}</Text>
                  <Text style={styles.helperText}>{strings.game.lessonLevel(lesson.level)}</Text>
                </TouchableOpacity>
              ))}
            </>
          ) : null}

          <Text style={styles.hubSectionTitle}>{strings.review.practiceModeTitle}</Text>
          <View style={styles.sourceGrid}>
            {MODE_OPTIONS.filter((option) => option.id !== "flashcard" || flashcardSource).map((option) => (
              <TouchableOpacity
                key={option.id}
                accessibilityRole="button"
                accessibilityState={{ selected: mode === option.id }}
                style={[styles.sourceOption, mode === option.id && styles.sourceOptionSelected]}
                onPress={() => onChooseMode(option.id)}
              >
                <Text style={styles.sourceOptionText}>{option.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </>
      )}
    </>
  );
}
