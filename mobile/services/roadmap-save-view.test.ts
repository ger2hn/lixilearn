import { strings } from "@/constants/strings";
import { getRoadmapSaveButton } from "./roadmap-save-view";

describe("roadmap save button state", () => {
  it("uses the shared loading label and disables while saving", () => {
    expect(getRoadmapSaveButton(true, false)).toEqual({ label: strings.common.loading, disabled: true });
  });

  it("changes from save to app entry after a successful save", () => {
    expect(getRoadmapSaveButton(false, false)).toEqual({ label: strings.onboarding.saveRoadmap, disabled: false });
    expect(getRoadmapSaveButton(false, true)).toEqual({ label: strings.onboarding.openApp, disabled: true });
  });
});
