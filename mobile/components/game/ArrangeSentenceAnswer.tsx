import { useState } from "react";
import { Text, TouchableOpacity, View } from "react-native";
import { gameStyles as styles } from "@/components/game/gameStyles";
import { strings } from "@/constants/strings";
import type { PlayableQuestion } from "@/services/api";
import { getFillBlankHint } from "@/utils/arrange-sentence";
import StyledTextInput from "@/components/ui/StyledTextInput";
import { theme } from "@/constants/theme";

interface ArrangeSentenceAnswerProps {
  question: PlayableQuestion;
  answer: string;
  disabled: boolean;
  isAnswered: boolean;
  wasCorrect: boolean;
  onChange: (answer: string) => void;
  onSubmit: () => void;
}

export default function ArrangeSentenceAnswer({
  question,
  answer,
  disabled,
  isAnswered,
  wasCorrect,
  onChange,
  onSubmit,
}: ArrangeSentenceAnswerProps) {
  const [selectedIndices, setSelectedIndices] = useState<number[]>([]);
  const [showFirstLetterHint, setShowFirstLetterHint] = useState(false);
  const tokens = question.options ?? [];
  const selectToken = (index: number): void => {
    const next = [...selectedIndices, index];
    setSelectedIndices(next);
    onChange(next.map((selected) => tokens[selected]).join(" "));
  };
  const removeToken = (position: number): void => {
    const next = selectedIndices.filter((_, index) => index !== position);
    setSelectedIndices(next);
    onChange(next.map((selected) => tokens[selected]).join(" "));
  };
  const selectedSet = new Set(selectedIndices);

  if (question.gameType === "multiple_choice") {
    return (
      <View style={styles.options}>
        {(question.options ?? []).map((option) => (
          <TouchableOpacity
            key={option}
            accessibilityRole="button"
            accessibilityState={{ selected: answer === option }}
            style={[
              styles.option,
              answer === option && styles.optionSelected,
              isAnswered && option === question.answer && styles.optionCorrect,
              isAnswered && answer === option && !wasCorrect && styles.optionIncorrect,
            ]}
            disabled={disabled}
            onPress={() => onChange(option)}
          >
            <Text style={styles.optionText}>{option}</Text>
          </TouchableOpacity>
        ))}
      </View>
    );
  }
  if (question.gameType === "fill_blank") {
    return (
      <View>
        <Text style={styles.answerLengthHint}>
          {getFillBlankHint(question.answer, showFirstLetterHint)}
        </Text>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityState={{ selected: showFirstLetterHint }}
          style={styles.hintButton}
          disabled={disabled}
          onPress={() => setShowFirstLetterHint(true)}
        >
          <Text style={styles.hintButtonText}>{strings.game.showFirstLetter}</Text>
        </TouchableOpacity>
        <StyledTextInput
          accessibilityLabel={strings.game.answer}
          frameStyle={styles.inputFrame}
          style={styles.input}
          value={answer}
          onChangeText={onChange}
          editable={!disabled}
          placeholder={strings.game.answerPlaceholder}
          placeholderTextColor={theme.colors.placeholder}
          autoCapitalize="none"
          returnKeyType="done"
          onSubmitEditing={onSubmit}
        />
      </View>
    );
  }
  return (
    <View style={styles.arrangeContainer}>
      <Text style={styles.arrangeLabel}>{strings.game.arrangeSelection}</Text>
      <View style={styles.arrangeTokens}>
        {selectedIndices.map((tokenIndex, position) => (
          <TouchableOpacity
            key={`${tokenIndex}-${position}`}
            accessibilityRole="button"
            accessibilityLabel={strings.game.removeArrangedWord(tokens[tokenIndex])}
            style={[styles.arrangeToken, styles.arrangeTokenSelected]}
            disabled={disabled}
            onPress={() => removeToken(position)}
          >
            <Text style={styles.optionText}>{tokens[tokenIndex]}</Text>
          </TouchableOpacity>
        ))}
        {selectedIndices.length === 0 ? (
          <Text style={styles.arrangePlaceholder}>{strings.game.arrangeEmpty}</Text>
        ) : null}
      </View>
      <View style={styles.arrangeTokens}>
        {tokens.map((token, index) => !selectedSet.has(index) ? (
          <TouchableOpacity
            key={`${index}-${token}`}
            accessibilityRole="button"
            style={styles.arrangeToken}
            disabled={disabled}
            onPress={() => selectToken(index)}
          >
            <Text style={styles.optionText}>{token}</Text>
          </TouchableOpacity>
        ) : null)}
      </View>
    </View>
  );
}
