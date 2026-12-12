import { Feather } from "@expo/vector-icons";
import { StyleSheet, View, TouchableOpacity, Text } from 'react-native';
import { strings } from "@/constants/strings";
import { goBackOrReplace } from "@/services/navigation";
import { theme } from "@/constants/theme";

type HeaderProps = {
  title?: string;
  showBackButton?: boolean;
  onBack?: () => void;
  rightIcon?: React.ReactNode;
  onRightPress?: () => void;
  rightActions?: React.ReactNode;
};

export default function Header({
  title = strings.common.headerDefault,
  showBackButton = true,
  onBack,
  rightIcon,
  onRightPress,
  rightActions,
}: HeaderProps) {
  const handleBack = () => {
    if (onBack) return onBack();
    goBackOrReplace("/(tabs)");
  };

  return (
    <View style={styles.header}>
      {showBackButton ? (
        <TouchableOpacity style={styles.backButton} onPress={handleBack}>
          <Feather name="chevron-left" size={theme.sizes.icon} color={theme.colors.text} />
        </TouchableOpacity>
      ) : (
        <View style={styles.backButton} /> // placeholder để giữ layout
      )}

      <Text style={styles.headerTitle}>{title}</Text>

      {rightActions ? (
        <View style={styles.rightActions}>{rightActions}</View>
      ) : rightIcon ? (
        <TouchableOpacity style={styles.menuButton} onPress={onRightPress}>
          {rightIcon}
        </TouchableOpacity>
      ) : (
        <View style={styles.menuButton} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: theme.spacing.large,
    paddingVertical: theme.spacing.small,
    minHeight: theme.sizes.touchTarget + theme.spacing.large,
    alignSelf: "center",
    width: "100%",
    maxWidth: theme.layout.listMaxWidth,
    borderBottomWidth: 1,
    borderBottomColor: "#F5F5F5",
  },
  backButton: {
    width: theme.sizes.touchTarget,
    height: theme.sizes.touchTarget,
    borderRadius: theme.radius.round,
    backgroundColor: "transparent",
    justifyContent: "center",
    alignItems: "center",
  },
  headerTitle: {
    position: "absolute",
    left: theme.sizes.touchTarget + theme.spacing.medium,
    right: theme.sizes.touchTarget + theme.spacing.medium,
    textAlign: "center",
    fontSize: theme.typography.subtitle,
    fontWeight: "700",
    color: theme.colors.text,
  },
  menuButton: {
    minWidth: theme.sizes.touchTarget,
    minHeight: theme.sizes.touchTarget,
    borderRadius: theme.radius.round,
    justifyContent: "center",
    alignItems: "center",
  },
  rightActions: {
    flexDirection: "row",
    alignItems: "center",
    minWidth: theme.sizes.touchTarget,
    minHeight: theme.sizes.touchTarget,
    justifyContent: "flex-end",
  },
});
