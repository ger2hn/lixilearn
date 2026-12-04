import { afterEach, describe, expect, it, vi } from "vitest";
import { env } from "../config/env";
import {
  predictLearningItems,
  type MlPredictionInput,
} from "./ml.service";

const originalMlServiceUrl = env.mlServiceUrl;

afterEach(() => {
  env.mlServiceUrl = originalMlServiceUrl;
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

function item(itemId: string): MlPredictionInput {
  return {
    itemId,
    deltaSeconds: 30,
    itemSeenBefore: 2,
    itemCorrectBefore: 1,
  };
}

function predictionResponse(items: MlPredictionInput[]) {
  return new Response(
    JSON.stringify({
      modelVersion: "rf_tuned_app",
      predictions: items.map(({ itemId }, index) => ({
        itemId,
        probability: 0.2 + index / 1000,
      })),
    }),
    { status: 200 },
  );
}

describe("predictLearningItems", () => {
  it("sends the request and returns validated model predictions", async () => {
    env.mlServiceUrl = "http://localhost:8000/";
    const input = [item("word_a"), item("word_b")];
    const fetchMock = vi.fn().mockResolvedValue(predictionResponse(input));
    vi.stubGlobal("fetch", fetchMock);

    const result = await predictLearningItems(input);
    const [url, options] = fetchMock.mock.calls[0] as [string, RequestInit];

    expect(result).toEqual({
      modelVersion: "rf_tuned_app",
      predictions: [
        { itemId: "word_a", probability: 0.2 },
        { itemId: "word_b", probability: 0.201 },
      ],
    });
    expect(url).toBe("http://localhost:8000/predict");
    expect(options.method).toBe("POST");
    expect(JSON.parse(String(options.body))).toEqual({ items: input });
    expect(options.signal).toBeInstanceOf(AbortSignal);
  });

  it("returns null when the request times out", async () => {
    env.mlServiceUrl = "http://localhost:8000";
    vi.useFakeTimers();
    const fetchMock = vi.fn(
      (_url: string, options: RequestInit): Promise<Response> =>
        new Promise((_, reject) => {
          options.signal?.addEventListener(
            "abort",
            () => reject(new DOMException("Request aborted", "AbortError")),
            { once: true },
          );
        }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const resultPromise = predictLearningItems([item("word_a")]);
    expect(fetchMock).toHaveBeenCalledOnce();
    await vi.advanceTimersByTimeAsync(3_000);

    await expect(resultPromise).resolves.toBeNull();
  });

  it("returns null when the ML service responds with an error", async () => {
    env.mlServiceUrl = "http://localhost:8000";
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response("unavailable", { status: 503 })),
    );

    await expect(predictLearningItems([item("word_a")])).resolves.toBeNull();
  });

  it("returns null without making a request when the service URL is missing", async () => {
    env.mlServiceUrl = undefined;
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    await expect(predictLearningItems([item("word_a")])).resolves.toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("splits requests into batches of at most 200 items", async () => {
    env.mlServiceUrl = "http://localhost:8000";
    const fetchMock = vi.fn(
      async (_url: string, options: RequestInit): Promise<Response> => {
        const requestBody = JSON.parse(String(options.body)) as {
          items: MlPredictionInput[];
        };
        expect(requestBody.items.length).toBeLessThanOrEqual(200);
        return predictionResponse(requestBody.items);
      },
    );
    vi.stubGlobal("fetch", fetchMock);
    const input = Array.from({ length: 201 }, (_, index) =>
      item(`word_${index}`),
    );

    const result = await predictLearningItems(input);

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(result?.predictions).toHaveLength(201);
    expect(result?.predictions[0].itemId).toBe("word_0");
    expect(result?.predictions[200].itemId).toBe("word_200");
  });
});
