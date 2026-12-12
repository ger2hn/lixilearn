import { useState } from "react";
import {
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from "react-native";
import { commonStyles } from "@/components/ui/commonStyles";

type StyledTextInputProps = TextInputProps & {
  frameStyle?: StyleProp<ViewStyle>;
};

export default function StyledTextInput({
  frameStyle,
  style,
  onFocus,
  onBlur,
  ...inputProps
}: StyledTextInputProps) {
  const [focused, setFocused] = useState(false);

  return (
    <View style={[commonStyles.inputFrame, frameStyle, focused && commonStyles.inputFrameFocused]}>
      <TextInput
        {...inputProps}
        style={[commonStyles.fieldInput, style]}
        onFocus={(event) => {
          setFocused(true);
          onFocus?.(event);
        }}
        onBlur={(event) => {
          setFocused(false);
          onBlur?.(event);
        }}
      />
    </View>
  );
}
