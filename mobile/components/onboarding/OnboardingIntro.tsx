import { useRef, useState } from "react";
import { ScrollView, Text, TouchableOpacity, View, useWindowDimensions } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { strings } from "@/constants/strings";
import { theme } from "@/constants/theme";
import { onboardingStyles as styles } from "@/components/onboarding/onboarding.styles";

const pages = strings.onboarding.introPages;
const icons = ["book-outline", "school-outline", "sparkles-outline"] as const;

export default function OnboardingIntro({ onFinish }: { onFinish: () => void }) {
  const scrollRef = useRef<ScrollView>(null);
  const [page, setPage] = useState(0);
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const pageWidth = windowWidth - theme.spacing.large * 2;
  const compactHeight = windowHeight < 480;

  const advance = () => {
    if (page === pages.length - 1) {
      onFinish();
      return;
    }
    const next = page + 1;
    setPage(next);
    scrollRef.current?.scrollTo({ x: pageWidth * next, animated: true });
  };

  return (
    <View style={styles.page}>
      <ScrollView
        ref={scrollRef}
        horizontal
        style={styles.spacer}
        contentContainerStyle={styles.introTrack}
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={(event) => {
          setPage(Math.round(event.nativeEvent.contentOffset.x / pageWidth));
        }}
      >
        {pages.map((item, index) => (
          <ScrollView key={item.title} style={[styles.introSlide, { width: pageWidth }]} contentContainerStyle={[styles.hero, compactHeight && styles.heroCompact]} keyboardShouldPersistTaps="handled">
            <View style={styles.introContent}>
              <View style={[styles.iconCircle, compactHeight && styles.iconCircleCompact]}>
                <Ionicons name={icons[index]} size={compactHeight ? 32 : 48} color={theme.colors.primary} />
              </View>
              <Text style={styles.title}>{item.title}</Text>
              <Text style={styles.subtitle}>{item.body}</Text>
            </View>
          </ScrollView>
        ))}
      </ScrollView>
      <View style={styles.dots}>
        {pages.map((item, index) => <View key={item.title} style={[styles.dot, index === page && styles.activeDot]} />)}
      </View>
      <View style={styles.actions}>
        <TouchableOpacity accessibilityRole="button" style={styles.button} onPress={advance}>
          <Text style={styles.buttonText}>{strings.onboarding.continue}</Text>
        </TouchableOpacity>
        <TouchableOpacity accessibilityRole="button" style={styles.secondaryButton} onPress={onFinish}>
          <Text style={styles.secondaryText}>{strings.onboarding.skipIntro}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}
