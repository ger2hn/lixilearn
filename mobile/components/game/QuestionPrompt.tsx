import { Text } from "react-native";
import type { PlayableQuestion } from "@/services/api";
import { gameStyles as styles } from "@/components/game/gameStyles";
import { strings } from "@/constants/strings";
import { getQuestionPresentation } from "@/utils/question-localization";

interface QuestionPromptProps {
  question: PlayableQuestion;
}

export default function QuestionPrompt({ question }: QuestionPromptProps) {
  const presentation = getQuestionPresentation(question);

  return (
    <>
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
