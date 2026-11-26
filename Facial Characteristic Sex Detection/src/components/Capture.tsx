import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2, Loader2, RotateCcw, Save, Sparkles } from "lucide-react";
import Camera from "./Camera";
import { analyzeImage, makeThumb } from "../lib/analysis";
import { consistencyScore, looksAvian, runModel } from "../lib/model";
import { getProfile, MIN_REFS, referenceCount } from "../lib/profile";
import {
  DEFAULT_TRAITS,
  SHOTS,
  TRAIT_OPTIONS,
  type ChickRecord,
  type ColorMetrics,
  type Prediction,
  type ShotType,
  type Traits,
  type ModelStatus,
} from "../lib/types";

interface Props {
  records: ChickRecord[];
  modelStatus: ModelStatus;
  onSave: (r: ChickRecord) => boolean;
  onSaved: () => void;
}

function Bar({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div>
      <div className="mb-1 flex justify-between text-xs text-stone-600">
        <span>{label}</span>
        <span className="font-medium tabular-nums">{value}%</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-stone-100">
        <div className="h-full rounded-full" style={{ width: `${Math.min(100, value)}%`, background: color }} />
      </div>
    </div>
  );
}

export default function Capture({ records, modelStatus, onSave, onSaved }: Props) {
  const [shot, setShot] = useState<ShotType>("face");
  const [square, setSquare] = useState<HTMLCanvasElement | null>(null);
  const [metrics, setMetrics] = useState<ColorMetrics | null>(null);
  const [embedding, setEmbedding] = useState<number[] | null>(null);
  const [preds, setPreds] = useState<Prediction[]>([]);
  const [inferring, setInferring] = useState(false);
  const [modelErr, setModelErr] = useState(false);
  const [traits, setTraits] = useState<Traits>(DEFAULT_TRAITS);
  const [chickId, setChickId] = useState("");
  const [notes, setNotes] = useState("");
  const [reference, setReference] = useState(false);
  const [error, setError] = useState("");

  const nextId = useMemo(() => `SN-${String(records.length + 1).padStart(3, "0")}`, [records.length]);

  const dataUrl = useMemo(() => square?.toDataURL("image/jpeg", 0.9) ?? "", [square]);

  const handleCapture = (c: HTMLCanvasElement) => {
    const m = analyzeImage(c, shot);
    setSquare(c);
    setMetrics(m);
    setTraits({ ...DEFAULT_TRAITS, downColor: m.downClass });
    setEmbedding(null);
    setPreds([]);
    setModelErr(false);
    setError("");
    setChickId("");
    setNotes("");
    setReference(false);
  };

  // run MobileNetV2 once the photo exists and the model is ready
  useEffect(() => {
    if (!square || modelStatus !== "ready") return;
    let alive = true;
    setInferring(true);
    runModel(square)
      .then((r) => {
        if (!alive) return;
        setEmbedding(r.embedding);
        setPreds(r.predictions);
      })
      .catch(() => alive && setModelErr(true))
      .finally(() => alive && setInferring(false));
    return () => {
      alive = false;
    };
  }, [square, modelStatus]);

  const profile = useMemo(() => getProfile(records, shot), [records, shot]);
  const refs = referenceCount(records, shot);
  const score = embedding && profile ? consistencyScore(embedding, profile) : null;
  const avian = preds.length ? looksAvian(preds) : null;

  const reset = () => {
    setSquare(null);
    setMetrics(null);
  };

  const save = () => {
    if (!square || !metrics) return;
    const rec: ChickRecord = {
      id: crypto.randomUUID(),
      createdAt: Date.now(),
      chickId: chickId.trim() || nextId,
      shot,
      thumb: makeThumb(square),
      embedding,
      predictions: preds,
      metrics,
      traits,
      notes,
      reference,
      consistency: score,
    };
    if (!onSave(rec)) {
      setError("Storage is full. Export your records and delete some old ones.");
      return;
    }
    reset();
    onSaved();
  };

  // ---------- CAPTURE VIEW ----------
  if (!square || !metrics) {
    return (
      <div className="px-4 pb-6">
        <div className="mb-4 grid grid-cols-3 gap-2 rounded-2xl bg-stone-200/60 p-1">
          {(Object.keys(SHOTS) as ShotType[]).map((k) => (
            <button
              key={k}
              onClick={() => setShot(k)}
              className={`rounded-xl py-2 text-sm font-medium transition ${
                shot === k ? "bg-white text-amber-700 shadow" : "text-stone-600"
              }`}
            >
              {SHOTS[k].short}
            </button>
          ))}
        </div>
        <Camera shot={shot} onCapture={handleCapture} />
        <p className="mt-5 rounded-2xl bg-amber-50 p-3 text-center text-sm text-amber-900 ring-1 ring-amber-200">
          <b>{SHOTS[shot].label}:</b> {SHOTS[shot].tip}
        </p>
      </div>
    );
  }

  // ---------- REVIEW VIEW ----------
  return (
    <div className="space-y-4 px-4 pb-6">
      <div className="flex gap-4 rounded-3xl bg-white p-3 shadow-sm ring-1 ring-stone-200">
        <img src={dataUrl} alt="Captured chick" className="h-28 w-28 shrink-0 rounded-2xl object-cover" />
        <div className="min-w-0 flex-1">
          <div className="text-xs font-medium uppercase tracking-wide text-amber-600">{SHOTS[shot].label}</div>
          <div className="mt-1 flex items-center gap-2">
            <span className="h-6 w-6 rounded-full ring-1 ring-black/10" style={{ background: metrics.hex }} />
            <span className="font-semibold text-stone-800">{metrics.downClass}</span>
          </div>
          <div className="mt-1 text-xs text-stone-500">
            Mean colour {metrics.hex} · H{metrics.hue}° S{metrics.sat}% V{metrics.val}%
          </div>
          <button onClick={reset} className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-amber-700">
            <RotateCcw className="h-4 w-4" /> Retake
          </button>
        </div>
      </div>

      {!metrics.quality.ok && (
        <div className="flex gap-2 rounded-2xl bg-red-50 p-3 text-sm text-red-800 ring-1 ring-red-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <ul className="space-y-0.5">
            {metrics.quality.issues.map((i) => (
              <li key={i}>{i}</li>
            ))}
          </ul>
        </div>
      )}

      {/* MobileNetV2 */}
      <section className="rounded-3xl bg-white p-4 shadow-sm ring-1 ring-stone-200">
        <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-stone-800">
          <Sparkles className="h-4 w-4 text-amber-500" /> MobileNetV2 analysis
        </h3>
        {modelStatus === "loading" && (
          <p className="flex items-center gap-2 text-sm text-stone-500">
            <Loader2 className="h-4 w-4 animate-spin" /> Model still loading…
          </p>
        )}
        {modelStatus === "error" && (
          <p className="text-sm text-red-700">
            Model could not be downloaded (check connection). Colour &amp; feather metrics below still work; you can save
            without an embedding.
          </p>
        )}
        {inferring && (
          <p className="flex items-center gap-2 text-sm text-stone-500">
            <Loader2 className="h-4 w-4 animate-spin" /> Extracting 1280-d embedding…
          </p>
        )}
        {modelErr && <p className="text-sm text-red-700">Inference failed on this image.</p>}
        {embedding && (
          <div className="space-y-3">
            {score !== null ? (
              <div>
                <div className="flex items-end justify-between">
                  <span className="text-sm text-stone-600">Consistency with your Supernick reference set</span>
                  <span
                    className={`text-2xl font-bold tabular-nums ${
                      score >= 70 ? "text-emerald-600" : score >= 45 ? "text-amber-600" : "text-red-600"
                    }`}
                  >
                    {score}
                  </span>
                </div>
                <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-stone-100">
                  <div
                    className={`h-full rounded-full ${
                      score >= 70 ? "bg-emerald-500" : score >= 45 ? "bg-amber-500" : "bg-red-500"
                    }`}
                    style={{ width: `${score}%` }}
                  />
                </div>
              </div>
            ) : (
              <p className="rounded-xl bg-stone-50 p-3 text-sm text-stone-600">
                Embedding captured. Save at least <b>{MIN_REFS}</b> verified <b>{SHOTS[shot].short.toLowerCase()}</b>{" "}
                reference photos ({refs}/{MIN_REFS}) to unlock the consistency score.
              </p>
            )}
            <div className="flex items-center gap-2 text-xs text-stone-500">
              {avian ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
              ) : (
                <AlertTriangle className="h-4 w-4 text-amber-500" />
              )}
              {avian ? "Subject check: bird detected" : "Subject check: no bird class in top-5 – confirm framing"}
            </div>
            <div className="text-[11px] text-stone-400">
              ImageNet top-5: {preds.map((p) => `${p.className} ${(p.probability * 100).toFixed(0)}%`).join(" · ")}
            </div>
          </div>
        )}
      </section>

      {/* Feather / colour metrics */}
      <section className="space-y-3 rounded-3xl bg-white p-4 shadow-sm ring-1 ring-stone-200">
        <h3 className="text-sm font-semibold text-stone-800">Down &amp; feather metrics</h3>
        <Bar label="Pale / white down" value={metrics.whitePct} color="#d6d3d1" />
        <Bar label="Yellow down" value={metrics.yellowPct} color="#facc15" />
        <Bar label="Buff / amber down" value={metrics.buffPct} color="#d97706" />
        <Bar label="Dark areas (eyes, shadow)" value={metrics.darkPct} color="#44403c" />
        <Bar label="Pigment (beak / shank / skin)" value={metrics.pigmentPct} color="#fb923c" />
        <div className="grid grid-cols-3 gap-2 pt-1 text-center">
          {[
            ["Fluffiness", metrics.texture],
            ["Barb alignment", metrics.coherence],
            ["Uniformity", 100 - metrics.contrast * 2 > 0 ? 100 - metrics.contrast * 2 : 0],
          ].map(([l, v]) => (
            <div key={l as string} className="rounded-2xl bg-amber-50 py-2">
              <div className="text-lg font-bold text-amber-700 tabular-nums">{v}</div>
              <div className="text-[11px] text-stone-500">{l}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Traits */}
      <section className="rounded-3xl bg-white p-4 shadow-sm ring-1 ring-stone-200">
        <h3 className="mb-3 text-sm font-semibold text-stone-800">Observed traits</h3>
        <div className="grid grid-cols-2 gap-3">
          {(Object.keys(TRAIT_OPTIONS) as (keyof Traits)[]).map((k) => (
            <label key={k} className={`text-xs text-stone-500 ${k === "wingFeather" ? "col-span-2" : ""}`}>
              {TRAIT_OPTIONS[k].label}
              <select
                value={traits[k]}
                onChange={(e) => setTraits({ ...traits, [k]: e.target.value })}
                className="mt-1 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2.5 text-sm text-stone-800"
              >
                {TRAIT_OPTIONS[k].options.map((o) => (
                  <option key={o}>{o}</option>
                ))}
              </select>
            </label>
          ))}
        </div>
        <label className="mt-3 block text-xs text-stone-500">
          Chick / tag ID
          <input
            value={chickId}
            onChange={(e) => setChickId(e.target.value)}
            placeholder={nextId}
            className="mt-1 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2.5 text-sm text-stone-800"
          />
        </label>
        <label className="mt-3 block text-xs text-stone-500">
          Notes (hatch batch, flock, tray…)
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={2}
            className="mt-1 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2.5 text-sm text-stone-800"
          />
        </label>
        <label className="mt-3 flex items-start gap-3 rounded-2xl bg-amber-50 p-3 text-sm text-amber-900">
          <input
            type="checkbox"
            checked={reference}
            onChange={(e) => setReference(e.target.checked)}
            className="mt-0.5 h-5 w-5 accent-amber-500"
          />
          <span>
            <b>Verified H&amp;N Supernick.</b> Use this photo as a reference sample for the breed profile.
          </span>
        </label>
      </section>

      {error && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      <button
        onClick={save}
        disabled={inferring}
        className="flex w-full items-center justify-center gap-2 rounded-2xl bg-amber-500 py-4 text-base font-semibold text-white shadow-lg active:scale-[.99] disabled:opacity-50"
      >
        <Save className="h-5 w-5" /> Save record
      </button>
    </div>
  );
}
