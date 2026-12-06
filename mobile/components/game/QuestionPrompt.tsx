import { useEffect, useState } from "react";
import { Text, TouchableOpacity, View } from "react-native";
import type { PlayableQuestion } from "@/services/api";
import { gameStyles as styles } from "@/components/game/gameStyles";
import { strings } from "@/constants/strings";
import {
  getReportedQuestionIds,
  markQuestionReported,
} from "@/services/reported-questions";
import { getQuestionPresentation } from "@/utils/question-localization";

interface QuestionPromptProps {
  question: PlayableQuestion;
}

export default function QuestionPrompt({ question }: QuestionPromptProps) {
  const presentation = getQuestionPresentation(question);
  const [reportedIds, setReportedIds] = useState<string[]>([]);

  useEffect(() => {
    let active = true;
    void getReportedQuestionIds().then((ids) => {
      if (active) setReportedIds(ids);
    });
    return () => {
      active = false;
    };
  }, []);

  const isReported = reportedIds.includes(question.id);
  const handleReportWrong = async (): Promise<void> => {
    setReportedIds(await markQuestionReported(question.id));
  };

  return (
    <>
      {question.source === "ai" ? (
        <View style={styles.questionHeaderRow}>
          <View style={styles.aiBadge}>
            <Text style={styles.aiBadgeText}>{strings.game.aiGeneratedBadge}</Text>
          </View>
          <TouchableOpacity
            accessibilityRole="button"
            style={styles.reportButton}
            disabled={isReported}
            onPress={() => void handleReportWrong()}
          >
            <Text
              style={[
                styles.reportButtonText,
                isReported && styles.reportButtonDone,
              ]}
            >
              {isReported
                ? strings.game.reportedWrongQuestion
                : strings.game.reportWrongQuestion}
            </Text>
          </TouchableOpacity>
        </View>
      ) : null}
      {question.passageText ? (
        <View style={styles.passageCard}>
          <Text style={styles.passageTitle}>
            {strings.game.readingPassageTitle}
          </Text>
          <Text style={styles.passageText}>{question.passageText}</Text>
        </View>
      ) : null}
      <Text style={styles.prompt}>{presentation.prompt}</Text>
      {presentation.englishPrompt ? (
        <Text style={styles.englishPrompt}>{presentation.englishPrompt}</Text>
      ) : null}
      {presentation.sentenceVi ? (
        <Text style={styles.sentenceMeaning}>
          {strings.game.sentenceMeaning}: {presentation.sentenceVi}
        </Text>
      ) : null}
    </>
  );
}
