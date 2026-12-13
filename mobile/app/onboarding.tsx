import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { BackHandler, ActivityIndicator, ScrollView, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router, useLocalSearchParams } from "expo-router";
import Header from "@/components/ui/Header";
import OnboardingIntro from "@/components/onboarding/OnboardingIntro";
import OnboardingGoalsForm from "@/components/onboarding/OnboardingGoalsForm";
import type { GoalValues } from "@/components/onboarding/OnboardingGoalsForm";
import PlacementQuestionCard from "@/components/onboarding/PlacementQuestionCard";
import PlacementResultsView from "@/components/onboarding/PlacementResultsView";
import RoadmapDraftPreview from "@/components/onboarding/RoadmapDraftPreview";
import { onboardingStyles as styles } from "@/components/onboarding/onboarding.styles";
import { api, type LearningLevel, type OnboardingInput, type OnboardingProfile, type PlacementQuestion, type PlacementResult, type RoadmapDraftResponse } from "@/services/api";
import { buildVocabularyTopics, isPlacementQuestionCountValid, summarizePlacementResult } from "@/services/onboarding";
import { getAllVocabularyData } from "@/data/vocabulary";
import { strings } from "@/constants/strings";
import { theme } from "@/constants/theme";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import { goBackOrReplace } from "@/services/navigation";
import { saveRoadmapOnce, type RoadmapSaveState } from "@/services/roadmap-save";

type Stage = "loading" | "intro" | "goals" | "choice" | "quiz" | "results" | "roadmap";
const defaultGoal: GoalValues = {};

export default function OnboardingScreen() {
  const { edit, retake } = useLocalSearchParams<{ edit?: string; retake?: string }>();
  const isEditing = edit === "1";
  const isRetakingPlacement = retake === "1";
  const [stage, setStage] = useState<Stage>("loading");
  const [goal, setGoal] = useState<GoalValues>(defaultGoal);
  const [profileOnboarding, setProfileOnboarding] = useState<OnboardingProfile | undefined>();
  const [questions, setQuestions] = useState<PlacementQuestion[]>([]);
  const [placementId, setPlacementId] = useState<string | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [index, setIndex] = useState(0);
  const [result, setResult] = useState<PlacementResult | null>(null);
  const [roadmapResponse, setRoadmapResponse] = useState<RoadmapDraftResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [isGeneratingRoadmap, setIsGeneratingRoadmap] = useState(false);
  const [roadmapSaved, setRoadmapSaved] = useState(false);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);
  const saveState = useRef<RoadmapSaveState>({ inProgress: false, saved: false });
  const [dialog, setDialog] = useState<{ title: string; message: string; confirmLabel: string; cancelLabel?: string; hideCancel?: boolean; action: () => void } | null>(null);
  const vocabTopics = useMemo(() => buildVocabularyTopics(getAllVocabularyData().allWords), []);

  useEffect(() => {
    let active = true;
    void api.getMe().then((profile) => {
      if (!active) return;
      setProfileOnboarding(profile.onboarding);
      if (profile.onboarding) {
        const { purpose, purposeNote, targetLevel, dailyMinutes } = profile.onboarding;
        setGoal({ purpose, purposeNote: purposeNote ?? undefined, targetLevel, dailyMinutes: dailyMinutes ?? undefined });
      }
      setStage(isEditing ? "goals" : "intro");
    }).catch(() => {
      if (active) { setError(strings.onboarding.loadFailed); setStage("intro"); }
    });
    return () => { active = false; };
  }, [isEditing]);

  const buildInput = useCallback((completed: boolean, placementStatus: OnboardingInput["placementStatus"], currentLevel?: OnboardingInput["currentLevel"]): OnboardingInput => ({
    completed,
    purpose: goal.purpose!,
    ...(goal.purpose === "other" && goal.purposeNote?.trim() ? { purposeNote: goal.purposeNote.trim() } : {}),
    targetLevel: goal.targetLevel!,
    ...(goal.dailyMinutes ? { dailyMinutes: goal.dailyMinutes } : {}),
    placementStatus,
    ...(currentLevel ? { currentLevel } : {}),
  }), [goal]);

  const openApp = () => router.replace("/(tabs)");

  const validateGoal = (): boolean => {
    setError(null);
    if (!goal.purpose || !goal.targetLevel) { setError(strings.onboarding.goalsRequired); return false; }
    if (goal.dailyMinutes !== undefined && (goal.dailyMinutes < 5 || goal.dailyMinutes > 480)) {
      setError(strings.onboarding.dailyMinutesInvalid); return false;
    }
    return true;
  };

  const saveGoals = async () => {
    if (!validateGoal()) return;
    setBusy(true);
    try {
      const status = profileOnboarding?.placementStatus === "done" ? "done" : "skipped";
      const updated = await api.updateOnboarding(buildInput(true, status, profileOnboarding?.currentLevel ?? undefined));
      setProfileOnboarding(updated.onboarding);
      setError(null);
      openApp();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : strings.onboarding.loadFailed);
    } finally { setBusy(false); }
  };

  const skipPlacement = async () => {
    setBusy(true);
    try {
      const updated = await api.updateOnboarding(buildInput(true, "skipped", profileOnboarding?.currentLevel ?? undefined));
      setProfileOnboarding(updated.onboarding);
      setDialog({ title: strings.onboarding.skipPlacement, message: strings.onboarding.skippedHint, confirmLabel: strings.onboarding.openApp, hideCancel: true, action: openApp });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : strings.onboarding.loadFailed);
    } finally { setBusy(false); }
  };

  const startPlacement = async () => {
    if (!validateGoal() || busy) return;
    setBusy(true); setError(null);
    try {
      await api.updateOnboarding(buildInput(false, "none"));
      const response = await api.startPlacement();
      if (!isPlacementQuestionCountValid(response.questions.length)) throw new Error(strings.onboarding.placementUnavailable);
      setQuestions(response.questions); setPlacementId(response.placementId); setAnswers({}); setIndex(0); setStage("quiz");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : strings.onboarding.placementUnavailable);
    } finally { setBusy(false); }
  };

  const makeRoadmap = async (placementResult: PlacementResult) => {
    setIsGeneratingRoadmap(true); setError(null);
    try {
      const response = await api.generateRoadmap({
        source: "placement", currentLevel: placementResult.currentLevel,
        targetLevel: goal.targetLevel!, purpose: goal.purpose!, vocabTopics,
        ...(goal.purposeNote?.trim() ? { userNote: goal.purposeNote.trim() } : {}),
      });
      setRoadmapResponse(response); setStage("roadmap");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : strings.onboarding.roadmapUnavailable);
    } finally { setIsGeneratingRoadmap(false); }
  };

  const submitPlacement = async () => {
    if (!placementId || busy) return;
    setBusy(true); setError(null);
    try {
      const response = await api.submitPlacement(placementId, questions.map((question) => ({ questionId: question.questionId, choice: answers[question.questionId] ?? "" })));
      setResult(response); setStage("results"); void makeRoadmap(response);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : strings.onboarding.placementUnavailable);
    } finally { setBusy(false); }
  };

  const confirmExitPlacement = useCallback(() => {
    setDialog({ title: strings.onboarding.leavePlacementTitle, message: strings.onboarding.leavePlacementMessage, confirmLabel: strings.onboarding.leavePlacement, cancelLabel: strings.onboarding.stayPlacement, action: () => { void skipPlacement(); } });
  }, [skipPlacement]);

  useEffect(() => {
    if (stage === "loading" || (isEditing && stage !== "quiz")) return;
    const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
      if (stage === "quiz") confirmExitPlacement();
      else if (isEditing) goBackOrReplace("/(tabs)");
      else if (stage === "goals") setStage("intro");
      else if (stage === "choice") setStage("goals");
      else if (stage === "results" || stage === "roadmap") openApp();
      return true;
    });
    return () => subscription.remove();
  }, [confirmExitPlacement, isEditing, stage]);

  const saveRoadmap = async () => {
    if (!roadmapResponse || busy || roadmapSaved || saveState.current.inProgress) return;
    setBusy(true); setError(null);
    await saveRoadmapOnce(
      saveState.current,
      () => api.createRoadmap(roadmapResponse.draft),
      () => {
      setRoadmapSaved(true);
      setSaveNotice(strings.onboarding.roadmapSaved);
      setTimeout(() => setSaveNotice(null), 2500);
      },
      (reason) => setError(reason instanceof Error ? reason.message : strings.onboarding.roadmapUnavailable),
    );
    setBusy(false);
  };

  const summary = result ? summarizePlacementResult(result, questions, { purpose: goal.purpose!, targetLevel: goal.targetLevel! }) : null;
  const currentQuestion = questions[index];
  const goBack = () => {
    if (stage === "quiz") { confirmExitPlacement(); return; }
    if (isEditing) goBackOrReplace("/(tabs)");
    else if (stage === "goals") setStage("intro");
    else if (stage === "choice") setStage("goals");
    else if (stage === "results" || stage === "roadmap") openApp();
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <Header title={strings.onboarding.title} showBackButton={isEditing || stage === "goals" || stage === "choice" || stage === "quiz"} onBack={goBack} />
      {stage === "loading" ? <View style={styles.centered}><ActivityIndicator size="large" color={theme.colors.primary} /></View> : null}
      {stage === "intro" ? <OnboardingIntro onFinish={() => { setError(null); setStage("goals"); }} /> : null}
      {stage === "goals" ? <OnboardingGoalsForm value={goal} onChange={setGoal} onContinue={isEditing && !isRetakingPlacement ? saveGoals : () => { if (validateGoal()) setStage("choice"); }} continueLabel={isEditing && !isRetakingPlacement ? strings.onboarding.saveGoals : strings.onboarding.continueToPlacement} error={error} /> : null}
      {stage === "choice" ? (
        <ScrollView contentContainerStyle={[styles.scrollContent, styles.choiceContent]} keyboardShouldPersistTaps="handled">
          <Text style={styles.title}>{strings.onboarding.placementChoiceTitle}</Text>
          <Text style={styles.subtitle}>{strings.onboarding.placementChoiceBody}</Text>
          {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
          {busy ? <ActivityIndicator style={{ marginVertical: theme.spacing.large }} color={theme.colors.primary} /> : null}
          <View style={styles.actions}>
            <TouchableOpacity accessibilityRole="button" disabled={busy} style={[styles.button, busy && styles.disabledButton]} onPress={() => { void startPlacement(); }}>
              <Text style={styles.buttonText}>{strings.onboarding.startPlacement}</Text>
            </TouchableOpacity>
            <TouchableOpacity accessibilityRole="button" disabled={busy} style={styles.secondaryButton} onPress={() => { void skipPlacement(); }}>
              <Text style={styles.secondaryText}>{strings.onboarding.skipPlacement}</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      ) : null}
      {stage === "quiz" && currentQuestion ? (
        <PlacementQuestionCard
          question={currentQuestion} index={index} choice={answers[currentQuestion.questionId]}
          onChoose={(choice) => setAnswers((previous) => ({ ...previous, [currentQuestion.questionId]: choice }))}
          onNext={() => index === questions.length - 1 ? void submitPlacement() : setIndex((value) => value + 1)}
          isLast={index === questions.length - 1} busy={busy} error={error}
        />
      ) : null}
      {stage === "results" && summary ? <PlacementResultsView summary={summary} isGeneratingRoadmap={isGeneratingRoadmap} error={error} onCreateRoadmap={() => { void makeRoadmap(result!); }} onOpenApp={openApp} /> : null}
      {stage === "roadmap" && roadmapResponse ? <RoadmapDraftPreview draft={roadmapResponse.draft} generatedBy={roadmapResponse.generatedBy} isSaving={busy} isSaved={roadmapSaved} notice={saveNotice} error={error} onSave={() => { void saveRoadmap(); }} onOpenApp={openApp} onLater={openApp} /> : null}
      <ConfirmDialog visible={Boolean(dialog)} title={dialog?.title ?? ""} message={dialog?.message ?? ""} confirmLabel={dialog?.confirmLabel ?? strings.common.save} cancelLabel={dialog?.cancelLabel ?? strings.common.cancel} hideCancel={dialog?.hideCancel} onCancel={() => setDialog(null)} onConfirm={() => { const action = dialog?.action; setDialog(null); action?.(); }} />
    </SafeAreaView>
  );
}
