import { Cpu, Layers, Loader2, RefreshCw } from "lucide-react";
import { download } from "../lib/storage";
import { MIN_REFS, referenceCount } from "../lib/profile";
import { SHOTS, type ChickRecord, type ModelStatus, type ShotType } from "../lib/types";
import { backendName } from "../lib/model";

interface Props {
  status: ModelStatus;
  records: ChickRecord[];
  onRetry: () => void;
}

const STAGES = [
  ["Input", "224 × 224 × 3 square crop"],
  ["Conv 3×3, stride 2", "32 filters"],
  ["17 × inverted-residual bottlenecks", "expansion 6, depthwise 3×3, linear projection"],
  ["Conv 1×1", "1280 filters"],
  ["Global average pool", "→ 1280-d embedding (used here)"],
  ["Dense + softmax", "1000 ImageNet classes (subject check)"],
];

export default function ModelInfo({ status, records, onRetry }: Props) {
  const exportData = () =>
    download(
      "supernick-dataset.json",
      JSON.stringify(
        records.map((r) => ({
          chickId: r.chickId,
          shot: r.shot,
          reference: r.reference,
          traits: r.traits,
          metrics: r.metrics,
          embedding: r.embedding,
        }))
      ),
      "application/json"
    );

  return (
    <div className="space-y-4 px-4 pb-6">
      <section className="rounded-3xl bg-gradient-to-br from-amber-400 to-orange-500 p-5 text-white shadow">
        <div className="flex items-center gap-2 text-sm font-medium opacity-90">
          <Cpu className="h-4 w-4" /> On-device model
        </div>
        <div className="mt-1 text-2xl font-bold">MobileNetV2 · α 1.0</div>
        <p className="mt-1 text-sm opacity-90">
          ~3.4 M parameters, runs in your browser via TensorFlow.js. Photos never leave the phone.
        </p>
        <div className="mt-3 flex items-center gap-2 text-sm">
          {status === "loading" && (
            <>
              <Loader2 className="h-4 w-4 animate-spin" /> Downloading weights…
            </>
          )}
          {status === "ready" && <>✅ Ready · backend: {backendName()}</>}
          {status === "error" && (
            <>
              ❌ Failed to load
              <button onClick={onRetry} className="ml-2 inline-flex items-center gap-1 rounded-full bg-white/25 px-3 py-1">
                <RefreshCw className="h-3 w-3" /> Retry
              </button>
            </>
          )}
        </div>
      </section>

      <section className="rounded-3xl bg-white p-4 shadow-sm ring-1 ring-stone-200">
        <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-stone-800">
          <Layers className="h-4 w-4 text-amber-500" /> Architecture
        </h3>
        <ol className="space-y-2">
          {STAGES.map(([a, b], i) => (
            <li key={a} className="flex gap-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-amber-100 text-xs font-bold text-amber-700">
                {i + 1}
              </span>
              <div>
                <div className="text-sm font-medium text-stone-800">{a}</div>
                <div className="text-xs text-stone-500">{b}</div>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="rounded-3xl bg-white p-4 shadow-sm ring-1 ring-stone-200">
        <h3 className="mb-3 text-sm font-semibold text-stone-800">Supernick reference profile</h3>
        <div className="space-y-3">
          {(Object.keys(SHOTS) as ShotType[]).map((s) => {
            const n = referenceCount(records, s);
            const pct = Math.min(100, (n / MIN_REFS) * 100);
            return (
              <div key={s}>
                <div className="mb-1 flex justify-between text-xs text-stone-600">
                  <span>{SHOTS[s].label}</span>
                  <span>
                    {n}/{MIN_REFS} {n >= MIN_REFS ? "✓ active" : ""}
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-stone-100">
                  <div className="h-full rounded-full bg-amber-500" style={{ width: `${pct}%` }} />
                </div>
              </div>
            );
          })}
        </div>
        <p className="mt-3 text-xs leading-relaxed text-stone-500">
          Photos you mark as <b>Verified H&amp;N Supernick</b> are averaged into a per-view embedding profile. New
          photos get a 0–100 consistency score from the cosine similarity to that profile. More and more varied
          references (different hatches, lighting) make the score more meaningful.
        </p>
        <button
          onClick={exportData}
          disabled={!records.length}
          className="mt-3 w-full rounded-xl bg-stone-100 py-2.5 text-sm font-medium text-stone-700 disabled:opacity-40"
        >
          Export dataset (JSON with embeddings)
        </button>
      </section>

      <section className="rounded-3xl bg-stone-100 p-4 text-xs leading-relaxed text-stone-600">
        <b className="text-stone-700">Honest limits:</b> the stock MobileNetV2 is trained on ImageNet, not on chicks, so
        it is used as a feature extractor, not a breed classifier. Colour, fluffiness and feather alignment are
        computed from pixels and are affected by lighting. Wing-feather length and other traits are recorded by you.
        Use the exported embeddings to train a dedicated MobileNetV2 head once you have a labelled dataset.
      </section>
    </div>
  );
}
