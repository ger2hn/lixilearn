import { deleteSessionWithCallbacks } from "./session-deletion";

describe("deleteSessionWithCallbacks", () => {
  it("waits for deletion and calls success with the selected session id", async () => {
    const remove = jest.fn().mockResolvedValue(undefined);
    const onDeleted = jest.fn();
    const onFailed = jest.fn();

    await expect(deleteSessionWithCallbacks("session-1", remove, onDeleted, onFailed))
      .resolves.toBe(true);

    expect(remove).toHaveBeenCalledWith("session-1");
    expect(onDeleted).toHaveBeenCalledTimes(1);
    expect(onFailed).not.toHaveBeenCalled();
  });

  it("keeps the screen in place and reports an API failure", async () => {
    const error = new Error("HTTP 404");
    const remove = jest.fn().mockRejectedValue(error);
    const onDeleted = jest.fn();
    const onFailed = jest.fn();

    await expect(deleteSessionWithCallbacks("missing-session", remove, onDeleted, onFailed))
      .resolves.toBe(false);

    expect(remove).toHaveBeenCalledWith("missing-session");
    expect(onDeleted).not.toHaveBeenCalled();
    expect(onFailed).toHaveBeenCalledWith(error);
  });
});
