import { useRef, useState } from "react";
import { router } from "expo-router";
import { strings } from "@/constants/strings";
import { api, type GeneratePracticeInput } from "@/services/api";
import { saveGeneratedPracticeSession } from "@/services/generated-practice-session";

export function useAiPracticeGeneration() {
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fallbackPrompt, setFallbackPrompt] = useState<{ message: string; action: () => void } | null>(null);
  const generationLock = useRef(false);

  const clearError = () => setError(null);
  const generate = async (input: GeneratePracticeInput): Promise<void> => {
    if (generationLock.current) return;
    generationLock.current = true;
    setIsGenerating(true);
    setError(null);
    try {
      const result = await api.generatePractice(input);
      if (result.questions.length === 0) {
        setError(
          result.fallbackReason === "no_valid_questions"
            ? strings.review.aiFallbackNoValidQuestions
            : result.fallbackReason === "ai_unavailable"
              ? strings.review.aiFallbackUnavailable
              : strings.review.aiGenerateFailed,
        );
        return;
      }
      const openPractice = () =>
        router.push({
          pathname: "/game",
          params: { aiSessionId: result.practiceSetId ?? saveGeneratedPracticeSession(result) },
        });
      if (result.generatedBy === "fallback") {
        setFallbackPrompt({
          message: result.fallbackReason === "no_valid_questions"
            ? strings.review.aiFallbackNoValidQuestions
            : strings.review.aiFallbackUnavailable,
          action: openPractice,
        });
      } else {
        openPractice();
      }
    } catch (requestError) {
      setError(
        requestError instanceof Error &&
          (requestError.message === strings.errors.apiNetwork ||
            requestError.message === strings.errors.apiTimeout)
          ? strings.review.aiConnectionFailed
          : requestError instanceof Error
            ? requestError.message
            : strings.review.aiGenerateFailed,
      );
    } finally {
      generationLock.current = false;
      setIsGenerating(false);
    }
  };

  return { isGenerating, error, generate, clearError, fallbackPrompt, closeFallback: () => setFallbackPrompt(null) };
}
