import type { ChickRecord } from "./types";

const KEY = "supernick-records-v1";

export function loadRecords(): ChickRecord[] {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as ChickRecord[]) : [];
  } catch {
    return [];
  }
}

export function saveRecords(list: ChickRecord[]): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
    return true;
  } catch {
    return false;
  }
}

export function download(name: string, text: string, mime: string) {
  const url = URL.createObjectURL(new Blob([text], { type: mime }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function toCSV(list: ChickRecord[]) {
  const head = [
    "chick_id","date","shot","reference","consistency","down_class","hex","hue","sat","val",
    "white_pct","yellow_pct","buff_pct","dark_pct","pigment_pct","texture","coherence","contrast",
    "trait_down","trait_head","trait_beak_shank","trait_eyes","trait_wing_feather","trait_navel","notes",
  ];
  const q = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const rows = list.map((r) =>
    [
      r.chickId, new Date(r.createdAt).toISOString(), r.shot, r.reference, r.consistency ?? "",
      r.metrics.downClass, r.metrics.hex, r.metrics.hue, r.metrics.sat, r.metrics.val,
      r.metrics.whitePct, r.metrics.yellowPct, r.metrics.buffPct, r.metrics.darkPct,
      r.metrics.pigmentPct, r.metrics.texture, r.metrics.coherence, r.metrics.contrast,
      r.traits.downColor, r.traits.headMarking, r.traits.beakShank, r.traits.eyes,
      r.traits.wingFeather, r.traits.navel, r.notes,
    ].map(q).join(",")
  );
  return [head.join(","), ...rows].join("\n");
}
