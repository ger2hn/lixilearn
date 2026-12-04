import { env } from "../config/env";

const ML_PREDICT_TIMEOUT_MS = 3_000;
const ML_PREDICT_BATCH_SIZE = 200;

export interface MlPredictionInput {
  itemId: string;
  deltaSeconds: number | null;
  itemSeenBefore: number;
  itemCorrectBefore: number;
}

export interface MlPrediction {
  itemId: string;
  probability: number;
}

export interface MlPredictionResult {
  modelVersion: string;
  predictions: MlPrediction[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isPredictionResult(
  value: unknown,
  items: MlPredictionInput[],
): value is MlPredictionResult {
  if (
    !isRecord(value) ||
    typeof value.modelVersion !== "string" ||
    !value.modelVersion ||
    !Array.isArray(value.predictions) ||
    value.predictions.length !== items.length
  ) {
    return false;
  }

  return value.predictions.every(
    (prediction, index) =>
      isRecord(prediction) &&
      prediction.itemId === items[index].itemId &&
      typeof prediction.probability === "number" &&
      Number.isFinite(prediction.probability) &&
      prediction.probability >= 0 &&
      prediction.probability <= 1,
  );
}

async function predictBatch(
  url: string,
  items: MlPredictionInput[],
): Promise<MlPredictionResult | null> {
  const controller = new AbortController();
  const timeout = setTimeout(
    () => controller.abort(),
    ML_PREDICT_TIMEOUT_MS,
  );

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items }),
      signal: controller.signal,
    });
    if (!response.ok) {
      return null;
    }

    const payload: unknown = await response.json();
    return isPredictionResult(payload, items) ? payload : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

export async function predictLearningItems(
  items: MlPredictionInput[],
): Promise<MlPredictionResult | null> {
  const configuredUrl = env.mlServiceUrl?.trim();
  if (!configuredUrl || items.length === 0) {
    return null;
  }

  const url = `${configuredUrl.replace(/\/+$/, "")}/predict`;
  const predictions: MlPrediction[] = [];
  let modelVersion: string | undefined;

  for (let offset = 0; offset < items.length; offset += ML_PREDICT_BATCH_SIZE) {
    const batch = items.slice(offset, offset + ML_PREDICT_BATCH_SIZE);
    const result = await predictBatch(url, batch);
    if (!result || (modelVersion && result.modelVersion !== modelVersion)) {
      return null;
    }
    modelVersion = result.modelVersion;
    predictions.push(...result.predictions);
  }

  return modelVersion ? { modelVersion, predictions } : null;
}
