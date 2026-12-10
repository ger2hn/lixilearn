import { strings } from "@/constants/strings";

export function getRoadmapSaveButton(isSaving: boolean, isSaved: boolean) {
  return {
    label: isSaving ? strings.common.loading : isSaved ? strings.onboarding.openApp : strings.onboarding.saveRoadmap,
    // Sau khi lưu, nút chuyển thành hành động vào app nên vẫn phải bấm được.
    disabled: isSaving,
  };
}

export function getRoadmapSaveAction(isSaved: boolean, onSave: () => void, onOpenApp: () => void): () => void {
  return isSaved ? onOpenApp : onSave;
}
