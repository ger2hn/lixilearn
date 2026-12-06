import { ScrollView, Text, TouchableOpacity } from "react-native";
import { gameStyles as styles } from "@/components/game/gameStyles";
import { strings } from "@/constants/strings";
import type { Lesson, Skill } from "@/services/api";

interface LessonPickerListProps {
  lessons: Lesson[];
  skill: Skill;
  letter: string | null;
  onSelectLesson: (lesson: Lesson) => void;
}

export default function LessonPickerList({
  lessons,
  skill,
  letter,
  onSelectLesson,
}: LessonPickerListProps) {
  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Text style={styles.resultText}>
        {skill === "vocabulary" && letter
          ? strings.game.chooseLetter(letter)
          : skill === "grammar"
            ? strings.game.chooseGrammar
            : strings.game.chooseTopic}
      </Text>
      {lessons.map((lesson) => (
        <TouchableOpacity
          key={lesson.id}
          accessibilityRole="button"
          style={styles.lessonCard}
          onPress={() => onSelectLesson(lesson)}
        >
          <Text style={styles.lessonTitle}>{lesson.title ?? lesson.topic}</Text>
          <Text style={styles.resultText}>
            {strings.game.lessonLevel(lesson.level)}
          </Text>
        </TouchableOpacity>
      ))}
    </ScrollView>
  );
}
