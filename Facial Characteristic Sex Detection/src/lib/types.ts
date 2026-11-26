export type ShotType = "face" | "wing" | "body";
export type ModelStatus = "loading" | "ready" | "error";

export const SHOTS: Record<
  ShotType,
  { label: string; short: string; tip: string }
> = {
  face: {
    label: "Face & head",
    short: "Face",
    tip: "Fill the oval with the head: eyes, beak and crown. Use even daylight, no flash.",
  },
  wing: {
    label: "Wing feathers",
    short: "Wing",
    tip: "Gently spread one wing flat on a neutral surface so primaries and coverts are visible.",
  },
  body: {
    label: "Body down",
    short: "Body",
    tip: "Photograph the back and flank from above so the down covers the frame.",
  },
};

export interface Traits {
  downColor: string;
  headMarking: string;
  beakShank: string;
  eyes: string;
  wingFeather: string;
  navel: string;
}

export const TRAIT_OPTIONS: Record<keyof Traits, { label: string; options: string[] }> = {
  downColor: {
    label: "Down colour",
    options: ["White / pale cream", "Yellow", "Buff / amber", "Mixed / other"],
  },
  headMarking: {
    label: "Head marking",
    options: ["None", "Faint crown spot", "Distinct crown spot", "Stripe"],
  },
  beakShank: {
    label: "Beak & shank",
    options: ["Pale yellow", "Yellow-pink", "Orange", "Dark / pigmented"],
  },
  eyes: {
    label: "Eyes",
    options: ["Bright & open", "Slightly dull", "Closed / sunken"],
  },
  wingFeather: {
    label: "Wing feathers",
    options: [
      "Not assessed",
      "Primaries longer than coverts",
      "Primaries equal to coverts",
      "Primaries shorter than coverts",
    ],
  },
  navel: {
    label: "Navel",
    options: ["Clean & closed", "Slightly open", "Open / unhealed"],
  },
};

export const DEFAULT_TRAITS: Traits = {
  downColor: "White / pale cream",
  headMarking: "None",
  beakShank: "Yellow-pink",
  eyes: "Bright & open",
  wingFeather: "Not assessed",
  navel: "Clean & closed",
};

export interface ColorMetrics {
  hex: string;
  hue: number;
  sat: number;
  val: number;
  whitePct: number;
  yellowPct: number;
  buffPct: number;
  darkPct: number;
  /** orange / pink pigment (beak, shank, skin) */
  pigmentPct: number;
  /** mean edge strength 0-100: fluffiness / feather detail */
  texture: number;
  /** orientation coherence 0-100: how aligned the feather barbs are */
  coherence: number;
  /** luminance std-dev 0-100: down uniformity (lower = more uniform) */
  contrast: number;
  downClass: string;
  quality: { ok: boolean; issues: string[] };
}

export interface Prediction {
  className: string;
  probability: number;
}

export interface ChickRecord {
  id: string;
  createdAt: number;
  chickId: string;
  shot: ShotType;
  thumb: string;
  embedding: number[] | null;
  predictions: Prediction[];
  metrics: ColorMetrics;
  traits: Traits;
  notes: string;
  reference: boolean;
  consistency: number | null;
}
