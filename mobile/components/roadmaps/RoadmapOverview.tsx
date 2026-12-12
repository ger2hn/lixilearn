import { useState } from "react";
import { KeyboardAvoidingView, Modal, Platform, RefreshControl, ScrollView, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import type { Roadmap, RoadmapStep } from "@/services/api";
import { strings } from "@/constants/strings";
import { roadmapStyles as styles } from "@/components/roadmaps/roadmapStyles";
import RoadmapStepItem from "@/components/roadmaps/RoadmapStepItem";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import StyledTextInput from "@/components/ui/StyledTextInput";
import { theme } from "@/constants/theme";

export default function RoadmapOverview({
  roadmaps,
  pendingStepKey,
  refreshing,
  onRefresh,
  onCreate,
  onToggleStep,
  onOpenStep,
  onActivate,
  onArchive,
  onDelete,
  onRename,
}: {
  roadmaps: Roadmap[];
  pendingStepKey: string | null;
  refreshing: boolean;
  onRefresh: () => void;
  onCreate: () => void;
  onToggleStep: (roadmap: Roadmap, step: RoadmapStep, done: boolean) => void;
  onOpenStep: (step: RoadmapStep) => void;
  onActivate: (roadmap: Roadmap) => void;
  onArchive: (roadmap: Roadmap) => void;
  onDelete: (roadmap: Roadmap) => void;
  onRename: (roadmap: Roadmap, title: string) => void;
}) {
  const [renameTarget, setRenameTarget] = useState<Roadmap | null>(null);
  const [title, setTitle] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<Roadmap | null>(null);
  const active = roadmaps.find((roadmap) => roadmap.status === "active");
  const archived = roadmaps.filter((roadmap) => roadmap.status === "archived");
  const purposeName = (roadmap: Roadmap) => strings.onboarding.purposes[roadmap.goal.purpose];

  const askDelete = (roadmap: Roadmap) => setDeleteTarget(roadmap);

  const renderRoadmapSteps = (roadmap: Roadmap) => roadmap.steps.map((step) => (
    <RoadmapStepItem
      key={step.id}
      step={step}
      pending={pendingStepKey !== null}
      onToggle={() => onToggleStep(roadmap, step, !step.done)}
      onOpen={() => onOpenStep(step)}
    />
  ));

  return (
    <>
      <ScrollView contentContainerStyle={styles.content} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.colors.primary} colors={[theme.colors.primary]} />}>
        <TouchableOpacity accessibilityRole="button" style={styles.button} onPress={onCreate}>
          <Text style={styles.buttonText}>{strings.roadmaps.create}</Text>
        </TouchableOpacity>

        {active ? (
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <Text style={styles.cardTitle}>{active.title}</Text>
              <TouchableOpacity accessibilityRole="button" accessibilityLabel={strings.roadmaps.rename} style={styles.iconButton} onPress={() => { setRenameTarget(active); setTitle(active.title); }}>
                <Ionicons name="pencil-outline" size={theme.sizes.icon} color={theme.colors.primary} />
              </TouchableOpacity>
            </View>
            <Text style={styles.body}>{strings.roadmaps.purposeLabel(purposeName(active))}</Text>
            <Text style={styles.body}>{strings.roadmaps.levelPath(active.currentLevel.toUpperCase(), active.goal.targetLevel.toUpperCase())}</Text>
            <Text style={styles.body}>{strings.roadmaps.progress(active.steps.filter((step) => step.done).length, active.steps.length)}</Text>
            <View style={styles.progressTrack}>
              <View style={[styles.progressFill, { width: `${active.steps.length ? active.steps.filter((step) => step.done).length / active.steps.length * 100 : 0}%` }]} />
            </View>
            {renderRoadmapSteps(active)}
            <View style={styles.actionRow}>
              <TouchableOpacity accessibilityRole="button" style={styles.secondaryButton} onPress={() => onArchive(active)}>
                <Text style={styles.secondaryText}>{strings.roadmaps.archive}</Text>
              </TouchableOpacity>
              <TouchableOpacity accessibilityRole="button" style={styles.secondaryButton} onPress={() => askDelete(active)}>
                <Text style={styles.secondaryText}>{strings.roadmaps.delete}</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : roadmaps.length > 0 ? (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>{strings.roadmaps.noActive}</Text>
          </View>
        ) : null}

        {archived.length > 0 ? <Text style={styles.section}>{strings.roadmaps.archived}</Text> : null}
        {archived.map((roadmap) => (
          <View key={roadmap.id} style={styles.card}>
            <View style={styles.cardHeader}>
              <Text style={styles.cardTitle}>{roadmap.title}</Text>
              <TouchableOpacity accessibilityRole="button" accessibilityLabel={strings.roadmaps.rename} style={styles.iconButton} onPress={() => { setRenameTarget(roadmap); setTitle(roadmap.title); }}>
                <Ionicons name="pencil-outline" size={theme.sizes.icon} color={theme.colors.primary} />
              </TouchableOpacity>
            </View>
            <Text style={styles.body}>{strings.roadmaps.purposeLabel(purposeName(roadmap))}</Text>
            <Text style={styles.body}>{strings.roadmaps.levelPath(roadmap.currentLevel.toUpperCase(), roadmap.goal.targetLevel.toUpperCase())}</Text>
            <View style={styles.actionRow}>
              <TouchableOpacity accessibilityRole="button" style={styles.button} onPress={() => onActivate(roadmap)}>
                <Text style={styles.buttonText}>{strings.roadmaps.activate}</Text>
              </TouchableOpacity>
              <TouchableOpacity accessibilityRole="button" style={styles.secondaryButton} onPress={() => askDelete(roadmap)}>
                <Text style={styles.secondaryText}>{strings.roadmaps.delete}</Text>
              </TouchableOpacity>
            </View>
          </View>
        ))}
      </ScrollView>

      <Modal visible={Boolean(renameTarget)} transparent animationType="fade" onRequestClose={() => setRenameTarget(null)}>
        <KeyboardAvoidingView style={styles.modalShade} behavior={Platform.OS === "ios" ? "padding" : undefined}>
          <View style={styles.modalCard}>
            <Text style={styles.cardTitle}>{strings.roadmaps.renameTitle}</Text>
            <StyledTextInput accessibilityLabel={strings.roadmaps.titleLabel} style={styles.input} frameStyle={styles.inputFrame} value={title} onChangeText={setTitle} maxLength={100} />
            <View style={styles.actionRow}>
              <TouchableOpacity accessibilityRole="button" style={styles.button} onPress={() => {
                const normalized = title.trim();
                if (renameTarget && normalized) onRename(renameTarget, normalized);
                setRenameTarget(null);
              }}>
                <Text style={styles.buttonText}>{strings.common.save}</Text>
              </TouchableOpacity>
              <TouchableOpacity accessibilityRole="button" style={styles.secondaryButton} onPress={() => setRenameTarget(null)}>
                <Text style={styles.secondaryText}>{strings.common.cancel}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
      <ConfirmDialog
        visible={Boolean(deleteTarget)}
        title={strings.roadmaps.confirmDeleteTitle}
        message={strings.roadmaps.confirmDeleteBody}
        confirmLabel={strings.roadmaps.delete}
        cancelLabel={strings.common.cancel}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          const target = deleteTarget;
          setDeleteTarget(null);
          if (target) onDelete(target);
        }}
      />
    </>
  );
}
