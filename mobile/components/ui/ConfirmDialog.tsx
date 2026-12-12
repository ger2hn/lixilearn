import { Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { theme } from "@/constants/theme";
import { runIfConfirmed } from "@/utils/confirmation";

export interface ConfirmDialogProps {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel?: string;
  hideCancel?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export default function ConfirmDialog({
  visible, title, message, confirmLabel, cancelLabel, hideCancel = false, onConfirm, onCancel,
}: ConfirmDialogProps) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <View style={styles.backdrop}>
        <View style={styles.dialog}>
          <Text style={styles.title}>{title}</Text>
          <ScrollView style={styles.messageScroll} contentContainerStyle={styles.messageContent}>
            <Text style={styles.message}>{message}</Text>
          </ScrollView>
          <View style={styles.actions}>
            {!hideCancel ? (
              <TouchableOpacity accessibilityRole="button" style={styles.cancelButton} onPress={onCancel}>
                <Text style={styles.cancelText}>{cancelLabel}</Text>
              </TouchableOpacity>
            ) : null}
            <TouchableOpacity
              accessibilityRole="button"
              style={styles.confirmButton}
              onPress={() => runIfConfirmed(true, onConfirm)}
            >
              <Text style={styles.confirmText}>{confirmLabel}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: "center", padding: theme.spacing.large, backgroundColor: theme.colors.overlay },
  dialog: { width: "100%", maxWidth: theme.layout.dialogMaxWidth, maxHeight: "80%", alignSelf: "center", borderRadius: theme.radius.large, padding: theme.spacing.large, backgroundColor: theme.colors.surface },
  title: { color: theme.colors.text, fontSize: theme.typography.subtitle, fontWeight: "700" },
  messageScroll: { flexGrow: 0, marginTop: theme.spacing.medium },
  messageContent: { paddingBottom: theme.spacing.xsmall },
  message: { color: theme.colors.textMuted, fontSize: theme.typography.body, lineHeight: theme.typography.lineHeight },
  actions: { flexDirection: "row", justifyContent: "flex-end", flexWrap: "wrap", gap: theme.spacing.small, marginTop: theme.spacing.large },
  cancelButton: { minHeight: theme.sizes.touchTarget, justifyContent: "center", alignItems: "center", paddingHorizontal: theme.spacing.medium },
  cancelText: { color: theme.colors.textMuted, fontSize: theme.typography.body, fontWeight: "600", textAlign: "center" },
  confirmButton: { minHeight: theme.sizes.touchTarget, justifyContent: "center", alignItems: "center", paddingHorizontal: theme.spacing.large, borderRadius: theme.radius.medium, backgroundColor: theme.colors.primary },
  confirmText: { color: theme.colors.white, fontSize: theme.typography.body, fontWeight: "700", textAlign: "center" },
});
