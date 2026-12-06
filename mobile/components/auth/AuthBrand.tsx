import { Ionicons } from "@expo/vector-icons";
import { Text, View } from "react-native";
import { theme } from "@/constants/theme";
import { strings } from "@/constants/strings";
import { authStyles } from "./authStyles";

export default function AuthBrand() {
  return (
    <View style={authStyles.brand}>
      <View style={authStyles.brandMark}>
        <Ionicons
          name="book-outline"
          size={theme.sizes.icon * 1.5}
          color={theme.colors.white}
        />
      </View>
      <Text style={authStyles.brandName}>{strings.auth.brandName}</Text>
    </View>
  );
}
