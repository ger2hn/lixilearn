export type RoadmapSaveState = { inProgress: boolean; saved: boolean };

export async function saveRoadmapOnce(
  state: RoadmapSaveState,
  save: () => Promise<unknown>,
  onSaved: () => void,
  onError: (error: unknown) => void,
): Promise<void> {
  if (state.inProgress || state.saved) return;
  state.inProgress = true;
  try {
    await save();
    state.saved = true;
    onSaved();
  } catch (error) {
    onError(error);
  } finally {
    state.inProgress = false;
  }
}
