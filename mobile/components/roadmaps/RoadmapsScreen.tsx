import { useCallback, useMemo, useRef, useState } from "react";
import { ActivityIndicator, RefreshControl, ScrollView, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router, type Href } from "expo-router";
import { useFocusEffect } from "expo-router";
import Header from "@/components/ui/Header";
import RoadmapOverview from "@/components/roadmaps/RoadmapOverview";
import RoadmapDraftForm from "@/components/roadmaps/RoadmapDraftForm";
import { roadmapStyles as styles } from "@/components/roadmaps/roadmapStyles";
import { api, type LearningLevel, type LearningPurpose, type Roadmap, type RoadmapStep } from "@/services/api";
import { buildVocabularyTopics } from "@/services/onboarding";
import { optimisticallyActivateRoadmap, roadmapStepDestination, restoreRoadmapStep, setRoadmapStepDone } from "@/services/roadmap-interactions";
import { getAllVocabularyData } from "@/data/vocabulary";
import { strings } from "@/constants/strings";
import { theme } from "@/constants/theme";

type ScreenMode = "overview" | "create";

export default function RoadmapsScreen() {
  const [roadmaps, setRoadmaps] = useState<Roadmap[]>([]);
  const [mode, setMode] = useState<ScreenMode>("overview");
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [pendingStepKey, setPendingStepKey] = useState<string | null>(null);
  const [profileGoal, setProfileGoal] = useState({ purpose: "daily" as LearningPurpose, current: "a1" as LearningLevel, target: "a2" as Exclude<LearningLevel, "a1"> });
  const loadedOnce = useRef(false);
  const vocabTopics = useMemo(() => buildVocabularyTopics(getAllVocabularyData().allWords), []);

  const load = useCallback(async () => {
    const refreshing = loadedOnce.current;
    if (refreshing) setIsRefreshing(true);
    else setIsLoading(true);
    setError(null);
    try {
      setRoadmaps(await api.getRoadmaps());
      try {
        const onboarding = (await api.getMe()).onboarding;
        if (onboarding) setProfileGoal({ purpose: onboarding.purpose, current: onboarding.currentLevel ?? "a1", target: onboarding.targetLevel });
      } catch { /* Mục tiêu có thể nhập ở biểu mẫu tạo lộ trình. */ }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : strings.roadmaps.loadFailed);
    } finally {
      loadedOnce.current = true;
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { void load(); }, [load]));

  const replaceRoadmap = (updated: Roadmap) => setRoadmaps((items) => items.map((item) => item.id === updated.id ? updated : item));

  const toggleStep = async (roadmap: Roadmap, step: RoadmapStep, done: boolean) => {
    if (pendingStepKey) return;
    setPendingStepKey(`${roadmap.id}:${step.id}`);
    setRoadmaps((items) => items.map((item) => item.id === roadmap.id ? setRoadmapStepDone(item, step.id, done) : item));
    setError(null);
    try { replaceRoadmap(await api.updateRoadmapStep(roadmap.id, step.id, done)); }
    catch (reason) {
      setRoadmaps((items) => items.map((item) => item.id === roadmap.id ? restoreRoadmapStep(item, roadmap, step.id) : item));
      setError(reason instanceof Error ? reason.message : strings.roadmaps.updateFailed);
    } finally { setPendingStepKey(null); }
  };

  const activate = async (roadmap: Roadmap) => {
    const previous = roadmaps;
    setRoadmaps(optimisticallyActivateRoadmap(previous, roadmap.id)); setError(null);
    try {
      const updated = await api.updateRoadmap(roadmap.id, { status: "active" });
      setRoadmaps((items) => items.map((item) => item.id === updated.id ? updated : { ...item, status: "archived" }));
    } catch (reason) {
      setRoadmaps(previous);
      setError(reason instanceof Error ? reason.message : strings.roadmaps.activateFailed);
    }
  };

  const update = async (roadmap: Roadmap, change: { title?: string; status?: Roadmap["status"] }) => {
    try {
      const updated = await api.updateRoadmap(roadmap.id, change);
      if (change.status === "active") setRoadmaps((items) => items.map((item) => item.id === updated.id ? updated : { ...item, status: "archived" }));
      else replaceRoadmap(updated);
      setError(null);
    } catch (reason) { setError(reason instanceof Error ? reason.message : strings.roadmaps.updateFailed); }
  };

  const deleteRoadmap = async (roadmap: Roadmap) => {
    const previous = roadmaps;
    setRoadmaps((items) => items.filter((item) => item.id !== roadmap.id));
    setNotice(null);
    try {
      await api.deleteRoadmap(roadmap.id);
      setError(null);
      setNotice(strings.common.deleteSucceeded);
    } catch (reason) {
      setRoadmaps(previous);
      setError(strings.common.deleteFailed);
    }
  };

  const saveDraft = async (draft: Parameters<typeof api.createRoadmap>[0]) => {
    const created = await api.createRoadmap(draft);
    setRoadmaps((items) => [created, ...items.map((item) => ({ ...item, status: "archived" as const }))]);
    setMode("overview");
  };

  const openStep = (step: RoadmapStep) => {
    const destination = roadmapStepDestination(step);
    if (!destination) setNotice(step.description || strings.roadmaps.customStepDescription);
    else router.push(destination as Href);
  };

  const openPlacement = () => router.push({ pathname: "/onboarding", params: { edit: "1", retake: "1" } });
  const refreshControl = <RefreshControl refreshing={isRefreshing} onRefresh={() => void load()} tintColor={theme.colors.primary} colors={[theme.colors.primary]} />;

  return (
    <SafeAreaView style={styles.screen}>
      <Header title={strings.roadmaps.title} />
      {isLoading ? (
        <View style={styles.centered}><ActivityIndicator size="large" color={theme.colors.primary} /><Text style={styles.body}>{strings.common.loading}</Text></View>
      ) : error && roadmaps.length === 0 ? (
        <ScrollView contentContainerStyle={styles.centered} refreshControl={refreshControl}><Text accessibilityRole="alert" style={styles.error}>{error}</Text><TouchableOpacity style={styles.button} onPress={() => void load()}><Text style={styles.buttonText}>{strings.roadmaps.retry}</Text></TouchableOpacity></ScrollView>
      ) : mode === "create" ? (
        <RoadmapDraftForm initialPurpose={profileGoal.purpose} initialCurrentLevel={profileGoal.current} initialTargetLevel={profileGoal.target} vocabTopics={vocabTopics} onCancel={() => setMode("overview")} onSave={saveDraft} />
      ) : roadmaps.length === 0 ? (
        <ScrollView contentContainerStyle={styles.centered} refreshControl={refreshControl}>
          {notice ? <Text style={styles.body}>{notice}</Text> : null}
          <Text style={styles.title}>{strings.roadmaps.emptyTitle}</Text>
          <Text style={styles.body}>{strings.roadmaps.emptyBody}</Text>
          <TouchableOpacity style={styles.button} onPress={openPlacement}><Text style={styles.buttonText}>{strings.roadmaps.takePlacement}</Text></TouchableOpacity>
          <TouchableOpacity style={styles.secondaryButton} onPress={() => setMode("create")}><Text style={styles.secondaryText}>{strings.roadmaps.createWithAi}</Text></TouchableOpacity>
        </ScrollView>
      ) : (
        <>
          {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
          {notice ? <Text style={styles.body}>{notice}</Text> : null}
          <RoadmapOverview
            roadmaps={roadmaps} pendingStepKey={pendingStepKey}
            refreshing={isRefreshing} onRefresh={() => void load()}
            onCreate={() => setMode("create")}
            onToggleStep={(roadmap, step, done) => void toggleStep(roadmap, step, done)}
            onOpenStep={openStep}
            onActivate={(roadmap) => void activate(roadmap)}
            onArchive={(roadmap) => void update(roadmap, { status: "archived" })}
            onDelete={(roadmap) => void deleteRoadmap(roadmap)}
            onRename={(roadmap, title) => void update(roadmap, { title })}
          />
        </>
      )}
    </SafeAreaView>
  );
}
