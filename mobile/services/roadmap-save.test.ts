import { saveRoadmapOnce, type RoadmapSaveState } from "./roadmap-save";

describe("saveRoadmapOnce", () => {
  it("saves only once and reports success", async () => {
    const state: RoadmapSaveState = { inProgress: false, saved: false };
    const save = jest.fn().mockResolvedValue(undefined);
    const onSaved = jest.fn();

    await saveRoadmapOnce(state, save, onSaved, jest.fn());
    await saveRoadmapOnce(state, save, onSaved, jest.fn());

    expect(save).toHaveBeenCalledTimes(1);
    expect(onSaved).toHaveBeenCalledTimes(1);
    expect(state.saved).toBe(true);
  });

  it("keeps the saved state false and allows retry after a failure", async () => {
    const state: RoadmapSaveState = { inProgress: false, saved: false };
    const failure = new Error("offline");
    const save = jest.fn().mockRejectedValueOnce(failure).mockResolvedValueOnce(undefined);
    const onError = jest.fn();

    await saveRoadmapOnce(state, save, jest.fn(), onError);
    expect(onError).toHaveBeenCalledWith(failure);
    expect(state.saved).toBe(false);

    await saveRoadmapOnce(state, save, jest.fn(), onError);
    expect(save).toHaveBeenCalledTimes(2);
    expect(state.saved).toBe(true);
  });
});
