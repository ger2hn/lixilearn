export async function deleteSessionWithCallbacks(
  sessionId: string,
  remove: (id: string) => Promise<void>,
  onDeleted: () => void,
  onFailed: (error: unknown) => void,
): Promise<boolean> {
  try {
    await remove(sessionId);
    onDeleted();
    return true;
  } catch (error) {
    onFailed(error);
    return false;
  }
}
