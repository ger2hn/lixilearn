import { strings } from "@/constants/strings";
import { getRoadmapSaveAction, getRoadmapSaveButton } from "./roadmap-save-view";

describe("roadmap save button state", () => {
  it("uses the shared loading label and disables while saving", () => {
    expect(getRoadmapSaveButton(true, false)).toEqual({ label: strings.common.loading, disabled: true });
  });

  it("changes from save to app entry after a successful save", () => {
    expect(getRoadmapSaveButton(false, false)).toEqual({ label: strings.onboarding.saveRoadmap, disabled: false });
    expect(getRoadmapSaveButton(false, true)).toEqual({ label: strings.onboarding.openApp, disabled: false });
  });

  it("invokes the app replacement exactly once after save without saving again", () => {
    const save = jest.fn();
    const replace = jest.fn();
    const openApp = () => replace("/(tabs)");
    const press = getRoadmapSaveAction(true, save, openApp);

    expect(getRoadmapSaveButton(false, true).disabled).toBe(false);
    press();

    expect(replace).toHaveBeenCalledTimes(1);
    expect(replace).toHaveBeenCalledWith("/(tabs)");
    expect(save).not.toHaveBeenCalled();
  });
});
