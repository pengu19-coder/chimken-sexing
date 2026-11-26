import * as tf from "@tensorflow/tfjs";
import * as mobilenet from "@tensorflow-models/mobilenet";
import type { Prediction } from "./types";

/**
 * MobileNetV2 (alpha 1.0, 224x224 input) running fully on-device through
 * TensorFlow.js. We use it two ways:
 *  - the 1280-d global-average-pool embedding as a visual "fingerprint"
 *  - the ImageNet head as a basic subject sanity check
 */
let modelPromise: Promise<mobilenet.MobileNet> | null = null;

export function loadModel() {
  if (!modelPromise) {
    modelPromise = (async () => {
      await tf.ready();
      return mobilenet.load({ version: 2, alpha: 1.0 });
    })();
    modelPromise.catch(() => {
      modelPromise = null;
    });
  }
  return modelPromise;
}

export function backendName() {
  try {
    return tf.getBackend();
  } catch {
    return "n/a";
  }
}

function l2(v: number[]) {
  let s = 0;
  for (const x of v) s += x * x;
  const n = Math.sqrt(s) || 1;
  return v.map((x) => x / n);
}

export async function runModel(
  canvas: HTMLCanvasElement
): Promise<{ embedding: number[]; predictions: Prediction[] }> {
  const m = await loadModel();
  const emb = tf.tidy(() => m.infer(canvas, true) as tf.Tensor);
  const raw = Array.from(await emb.data());
  emb.dispose();
  const preds = await m.classify(canvas, 5);
  const embedding = l2(raw).map((x) => Math.round(x * 1e4) / 1e4);
  return {
    embedding,
    predictions: preds.map((p) => ({
      className: p.className.split(",")[0],
      probability: p.probability,
    })),
  };
}

export function cosine(a: number[], b: number[]) {
  let s = 0;
  const n = Math.min(a.length, b.length);
  for (let i = 0; i < n; i++) s += a[i] * b[i];
  return s;
}

export function meanEmbedding(list: number[][]) {
  if (!list.length) return null;
  const out = new Array(list[0].length).fill(0);
  for (const e of list) for (let i = 0; i < out.length; i++) out[i] += e[i];
  return l2(out.map((x) => x / list.length));
}

/** Map cosine similarity to a 0-100 relative consistency score. */
export function consistencyScore(embedding: number[], profile: number[]) {
  const c = cosine(embedding, profile);
  return Math.round(Math.max(0, Math.min(1, (c - 0.55) / 0.4)) * 100);
}

const CHICKEN_WORDS = ["hen", "cock", "chicken", "rooster", "fowl", "bird", "goose", "duck", "peacock", "partridge", "quail", "pheasant", "ostrich", "grouse"];

export function looksAvian(preds: Prediction[]) {
  return preds.some((p) => CHICKEN_WORDS.some((w) => p.className.toLowerCase().includes(w)));
}
