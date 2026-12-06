import { Text, TouchableOpacity, View } from "react-native";
import type { VocabularyWord } from "@/types/vocabulary";
import { reviewStyles as styles } from "@/components/review/reviewStyles";
import { strings } from "@/constants/strings";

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
  const definition = word.senses[0]?.definition ?? strings.review.noMeaning;
  const example = word.senses
    .flatMap((sense) => sense.examples)
    .find((item) => item.x.trim())?.x;

  return (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityLabel={isFlipped ? strings.review.back : strings.review.flip}
      style={styles.card}
      onPress={onFlip}
      activeOpacity={0.9}
    >
      {isFlipped ? (
        <View style={styles.back}>
          <Text style={styles.sectionLabel}>{strings.review.meaning}</Text>
          <Text style={styles.definition}>{definition}</Text>
          <Text style={styles.sectionLabel}>{strings.review.example}</Text>
          <Text style={styles.example}>
            {example ?? strings.review.noExample}
          </Text>
        </View>
      ) : (
        <View style={styles.front}>
          <Text style={styles.word}>{word.word}</Text>
          <Text style={styles.partOfSpeech}>
            {strings.vocabulary.partOfSpeechNames[word.pos] ?? word.pos} ({word.pos})
          </Text>
          <Text style={styles.phonetic}>
            {strings.review.ukPronunciation} {word.phonetic_text || "—"}  ·  {strings.review.usPronunciation} {word.phonetic_am_text || "—"}
          </Text>
          <View style={styles.revealButton}>
            <Text style={styles.revealButtonText}>{strings.review.flip}</Text>
          </View>
        </View>
      )}
    </TouchableOpacity>
  );
}
