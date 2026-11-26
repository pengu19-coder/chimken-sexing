import type { ColorMetrics, ShotType } from "./types";

const SIZE = 224;

function rgb2hsv(r: number, g: number, b: number) {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  let h = 0;
  if (d) {
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  return { h, s: max ? d / max : 0, v: max };
}

/** Center-crop any image/canvas into a square 224x224 canvas (MobileNetV2 input). */
export function toSquare(src: CanvasImageSource, w: number, h: number, size = SIZE) {
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d")!;
  const s = Math.min(w, h);
  ctx.drawImage(src, (w - s) / 2, (h - s) / 2, s, s, 0, 0, size, size);
  return c;
}

export function makeThumb(canvas: HTMLCanvasElement, size = 200) {
  const t = document.createElement("canvas");
  t.width = size;
  t.height = size;
  t.getContext("2d")!.drawImage(canvas, 0, 0, size, size);
  return t.toDataURL("image/jpeg", 0.72);
}

const hex = (n: number) => Math.round(n).toString(16).padStart(2, "0");

export function analyzeImage(square: HTMLCanvasElement, shot: ShotType): ColorMetrics {
  const ctx = square.getContext("2d")!;
  const { data } = ctx.getImageData(0, 0, SIZE, SIZE);

  const c = SIZE / 2;
  const radius = SIZE * 0.4;
  const inROI = (x: number, y: number) =>
    shot === "face"
      ? (x - c) ** 2 + (y - c) ** 2 <= radius ** 2
      : Math.abs(x - c) <= radius && Math.abs(y - c) <= radius;

  const lum = new Float32Array(SIZE * SIZE);
  for (let i = 0; i < SIZE * SIZE; i++) {
    lum[i] = 0.299 * data[i * 4] + 0.587 * data[i * 4 + 1] + 0.114 * data[i * 4 + 2];
  }

  let n = 0, R = 0, G = 0, B = 0;
  let white = 0, yellow = 0, buff = 0, dark = 0, pigment = 0;
  let lumSum = 0, lumSq = 0;
  let gradSum = 0, jxx = 0, jyy = 0, jxy = 0;

  for (let y = 1; y < SIZE - 1; y++) {
    for (let x = 1; x < SIZE - 1; x++) {
      if (!inROI(x, y)) continue;
      const i = y * SIZE + x;
      const r = data[i * 4], g = data[i * 4 + 1], b = data[i * 4 + 2];
      const { h, s, v } = rgb2hsv(r, g, b);
      n++;
      R += r; G += g; B += b;
      const L = lum[i];
      lumSum += L; lumSq += L * L;

      if (v < 0.28) dark++;
      else if (s < 0.2 && v > 0.72) white++;
      else if (h >= 38 && h <= 66 && s >= 0.22) yellow++;
      else if (h >= 18 && h < 38 && s >= 0.3) buff++;
      if (((h >= 0 && h < 24) || h > 340) && s >= 0.3 && v >= 0.5) pigment++;

      const gx = lum[i + 1] - lum[i - 1];
      const gy = lum[i + SIZE] - lum[i - SIZE];
      gradSum += Math.hypot(gx, gy);
      jxx += gx * gx; jyy += gy * gy; jxy += gx * gy;
    }
  }
  n = n || 1;

  const mr = R / n, mg = G / n, mb = B / n;
  const hsv = rgb2hsv(mr, mg, mb);
  const meanL = lumSum / n;
  const sd = Math.sqrt(Math.max(0, lumSq / n - meanL * meanL));
  const tr = jxx + jyy || 1;
  const coherence = Math.sqrt((jxx - jyy) ** 2 + 4 * jxy ** 2) / tr;
  const texture = Math.min(100, (gradSum / n / 40) * 100);

  const wp = (white / n) * 100;
  const yp = (yellow / n) * 100;
  const bp = (buff / n) * 100;
  const best = Math.max(wp, yp, bp);
  let downClass = "Mixed / other";
  if (best >= 18) {
    downClass = best === wp ? "White / pale cream" : best === yp ? "Yellow" : "Buff / amber";
  }

  const issues: string[] = [];
  if (meanL < 70) issues.push("Too dark – move to brighter, even light");
  if (meanL > 225) issues.push("Overexposed – reduce glare");
  if (texture < 7) issues.push("Looks blurry or flat – tap to focus and hold steady");
  if ((dark / n) * 100 > 45) issues.push("Large shadow area – avoid strong shadows");

  return {
    hex: `#${hex(mr)}${hex(mg)}${hex(mb)}`,
    hue: Math.round(hsv.h),
    sat: Math.round(hsv.s * 100),
    val: Math.round(hsv.v * 100),
    whitePct: Math.round(wp),
    yellowPct: Math.round(yp),
    buffPct: Math.round(bp),
    darkPct: Math.round((dark / n) * 100),
    pigmentPct: Math.round((pigment / n) * 100),
    texture: Math.round(texture),
    coherence: Math.round(coherence * 100),
    contrast: Math.round((sd / 255) * 100),
    downClass,
    quality: { ok: issues.length === 0, issues },
  };
}
