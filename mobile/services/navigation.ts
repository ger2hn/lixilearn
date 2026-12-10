import { router, type Href } from "expo-router";

type BackNavigation = Pick<typeof router, "canGoBack" | "back" | "replace">;

export function goBackOrReplace(fallback: Href, navigation: BackNavigation = router): void {
  if (navigation.canGoBack()) navigation.back();
  else navigation.replace(fallback);
}
