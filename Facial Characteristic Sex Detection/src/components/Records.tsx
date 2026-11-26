import { useState } from "react";
import { ChevronDown, Download, Trash2 } from "lucide-react";
import { download, toCSV } from "../lib/storage";
import { SHOTS, TRAIT_OPTIONS, type ChickRecord, type Traits } from "../lib/types";

interface Props {
  records: ChickRecord[];
  onDelete: (id: string) => void;
  onToggleRef: (id: string) => void;
}

export default function Records({ records, onDelete, onToggleRef }: Props) {
  const [open, setOpen] = useState<string | null>(null);

  if (!records.length) {
    return (
      <div className="px-8 py-20 text-center text-stone-500">
        <div className="mb-3 text-5xl">🐥</div>
        <p className="font-medium text-stone-700">No chicks recorded yet</p>
        <p className="mt-1 text-sm">Capture a face, wing or body photo to start building your Supernick profile.</p>
      </div>
    );
  }

  return (
    <div className="space-y-3 px-4 pb-6">
      <div className="flex items-center justify-between">
        <p className="text-sm text-stone-500">
          {records.length} record{records.length > 1 && "s"} · {records.filter((r) => r.reference).length} reference
        </p>
        <button
          onClick={() => download("supernick-chicks.csv", toCSV(records), "text/csv")}
          className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-sm font-medium text-amber-700 shadow-sm ring-1 ring-stone-200"
        >
          <Download className="h-4 w-4" /> CSV
        </button>
      </div>

      {records.map((r) => {
        const isOpen = open === r.id;
        return (
          <div key={r.id} className="overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-stone-200">
            <button onClick={() => setOpen(isOpen ? null : r.id)} className="flex w-full items-center gap-3 p-3 text-left">
              <img src={r.thumb} alt="" className="h-16 w-16 rounded-2xl object-cover" />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-stone-800">{r.chickId}</span>
                  {r.reference && (
                    <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                      REFERENCE
                    </span>
                  )}
                </div>
                <div className="text-xs text-stone-500">
                  {SHOTS[r.shot].label} · {new Date(r.createdAt).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}
                </div>
                <div className="mt-1 flex items-center gap-1.5 text-xs text-stone-600">
                  <span className="h-3 w-3 rounded-full ring-1 ring-black/10" style={{ background: r.metrics.hex }} />
                  {r.metrics.downClass}
                  {r.consistency !== null && <span className="ml-2 font-semibold text-amber-700">· score {r.consistency}</span>}
                </div>
              </div>
              <ChevronDown className={`h-5 w-5 text-stone-400 transition ${isOpen ? "rotate-180" : ""}`} />
            </button>

            {isOpen && (
              <div className="space-y-3 border-t border-stone-100 p-4 text-sm">
                <dl className="grid grid-cols-2 gap-x-3 gap-y-2">
                  {(Object.keys(TRAIT_OPTIONS) as (keyof Traits)[]).map((k) => (
                    <div key={k} className={k === "wingFeather" ? "col-span-2" : ""}>
                      <dt className="text-[11px] text-stone-400">{TRAIT_OPTIONS[k].label}</dt>
                      <dd className="text-stone-800">{r.traits[k]}</dd>
                    </div>
                  ))}
                </dl>
                <div className="grid grid-cols-4 gap-2 text-center text-xs">
                  {[
                    ["Fluff", r.metrics.texture],
                    ["Align", r.metrics.coherence],
                    ["Dark%", r.metrics.darkPct],
                    ["Pigm%", r.metrics.pigmentPct],
                  ].map(([l, v]) => (
                    <div key={l as string} className="rounded-xl bg-amber-50 py-1.5">
                      <div className="font-bold text-amber-700">{v}</div>
                      <div className="text-stone-500">{l}</div>
                    </div>
                  ))}
                </div>
                {r.notes && <p className="rounded-xl bg-stone-50 p-2 text-stone-600">{r.notes}</p>}
                {r.predictions.length > 0 && (
                  <p className="text-[11px] text-stone-400">
                    ImageNet: {r.predictions.slice(0, 3).map((p) => p.className).join(", ")}
                  </p>
                )}
                <div className="flex gap-2">
                  {r.embedding && (
                    <button
                      onClick={() => onToggleRef(r.id)}
                      className="flex-1 rounded-xl bg-stone-100 py-2 font-medium text-stone-700"
                    >
                      {r.reference ? "Remove from reference" : "Mark as reference"}
                    </button>
                  )}
                  <button
                    onClick={() => {
                      if (confirm("Delete this record?")) onDelete(r.id);
                    }}
                    className="flex items-center justify-center gap-1 rounded-xl bg-red-50 px-4 py-2 font-medium text-red-700"
                  >
                    <Trash2 className="h-4 w-4" /> Delete
                  </button>
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
