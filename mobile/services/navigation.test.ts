import { goBackOrReplace } from "./navigation";

const mockRouter = { canGoBack: jest.fn(), back: jest.fn(), replace: jest.fn() };

describe("goBackOrReplace", () => {
  beforeEach(() => jest.clearAllMocks());

  it("goes back when the navigator has a previous screen", () => {
    mockRouter.canGoBack.mockReturnValue(true);

    goBackOrReplace("/(tabs)", mockRouter);

    expect(mockRouter.back).toHaveBeenCalledTimes(1);
    expect(mockRouter.replace).not.toHaveBeenCalled();
  });

  it("replaces the route with the main tabs when the stack has no previous screen", () => {
    mockRouter.canGoBack.mockReturnValue(false);

    goBackOrReplace("/(tabs)", mockRouter);

    expect(mockRouter.replace).toHaveBeenCalledWith("/(tabs)");
    expect(mockRouter.back).not.toHaveBeenCalled();
  });
});
