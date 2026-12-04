import { Text, TouchableOpacity, View } from "react-native";
import type { VocabularyWord } from "@/types/vocabulary";
import { reviewStyles as styles } from "@/components/review/reviewStyles";

interface FlashcardCardProps {
  word: VocabularyWord;
  isFlipped: boolean;
  onFlip: () => void;
}

export default function FlashcardCard({
  word,
  isFlipped,
  onFlip,
}: FlashcardCardProps) {
  const definition = word.senses[0]?.definition ?? "Chưa có nghĩa cho từ này.";
  const example = word.senses
    .flatMap((sense) => sense.examples)
    .find((item) => item.x.trim())?.x;

  return (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityLabel={isFlipped ? "Mặt sau của thẻ" : "Lật thẻ"}
      style={styles.card}
      onPress={onFlip}
      activeOpacity={0.9}
    >
      {isFlipped ? (
        <View style={styles.back}>
          <Text style={styles.sectionLabel}>Nghĩa</Text>
          <Text style={styles.definition}>{definition}</Text>
          <Text style={styles.sectionLabel}>Ví dụ</Text>
          <Text style={styles.example}>
            {example ?? "Từ này chưa có ví dụ trong dữ liệu."}
          </Text>
        </View>
      ) : (
        <View style={styles.front}>
          <Text style={styles.word}>{word.word}</Text>
          <Text style={styles.partOfSpeech}>{word.pos}</Text>
          <Text style={styles.phonetic}>
            UK {word.phonetic_text || "—"}  ·  US {word.phonetic_am_text || "—"}
          </Text>
          <View style={styles.revealButton}>
            <Text style={styles.revealButtonText}>Lật thẻ</Text>
          </View>
        </View>
      )}
    </TouchableOpacity>
  );
}
