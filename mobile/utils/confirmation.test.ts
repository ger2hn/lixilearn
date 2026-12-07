import { runIfConfirmed } from "@/utils/confirmation";

describe("runIfConfirmed", () => {
  it("runs the destructive action only after confirmation", () => {
    const action = jest.fn();
    runIfConfirmed(false, action);
    expect(action).not.toHaveBeenCalled();
    runIfConfirmed(true, action);
    expect(action).toHaveBeenCalledTimes(1);
  });
});
