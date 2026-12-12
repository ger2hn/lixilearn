import { useState, type ReactNode } from "react";
import { TextInput, View, type StyleProp, type TextInputProps, type ViewStyle } from "react-native";
import { commonStyles } from "@/components/ui/commonStyles";

type FocusHandlers = {
  onFocus: NonNullable<TextInputProps["onFocus"]>;
  onBlur: NonNullable<TextInputProps["onBlur"]>;
};

type FocusedInputFrameProps = {
  style: StyleProp<ViewStyle>;
  children: (handlers: FocusHandlers) => ReactNode;
};

export default function FocusedInputFrame({ style, children }: FocusedInputFrameProps) {
  const [focused, setFocused] = useState(false);
  const handlers: FocusHandlers = {
    onFocus: () => setFocused(true),
    onBlur: () => setFocused(false),
  };

  return (
    <View style={[style, commonStyles.focusedInputFrame, focused && commonStyles.focusedInputFrameActive]}>
      {children(handlers)}
    </View>
  );
}
