import { strings } from "@/constants/strings";

export function getRoadmapSaveButton(isSaving: boolean, isSaved: boolean) {
  return {
    label: isSaving ? strings.common.loading : isSaved ? strings.onboarding.openApp : strings.onboarding.saveRoadmap,
    disabled: isSaving || isSaved,
  };
}
