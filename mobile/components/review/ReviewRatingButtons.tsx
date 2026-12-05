import { Text, TouchableOpacity, View } from "react-native";
import type { SubmitReviewInput } from "@/services/api";
import { reviewStyles as styles } from "@/components/review/reviewStyles";
import { strings } from "@/constants/strings";

interface ReviewRatingButtonsProps {
  disabled: boolean;
  onRate: (quality: SubmitReviewInput["quality"]) => void;
}

const ratings = [
  { label: strings.review.ratings.again, quality: 1, style: styles.again },
  { label: strings.review.ratings.hard, quality: 3, style: styles.hard },
  { label: strings.review.ratings.good, quality: 4, style: styles.good },
  { label: strings.review.ratings.easy, quality: 5, style: styles.easy },
] as const;

export default function ReviewRatingButtons({
  disabled,
  onRate,
}: ReviewRatingButtonsProps) {
  return (
    <View style={styles.ratingContainer}>
      {ratings.map((rating) => (
        <TouchableOpacity
          key={rating.quality}
          accessibilityRole="button"
          style={[
            styles.ratingButton,
            rating.style,
            disabled && styles.disabled,
          ]}
          disabled={disabled}
          onPress={() => onRate(rating.quality)}
        >
          <Text
            style={[
              styles.ratingButtonText,
              rating.quality === 3 && styles.hardButtonText,
            ]}
          >
            {rating.label}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}
