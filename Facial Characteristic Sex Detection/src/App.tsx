import { useCallback, useEffect, useState } from "react";
import { Camera, Cpu, ListChecks } from "lucide-react";
import Capture from "./components/Capture";
import Records from "./components/Records";
import ModelInfo from "./components/ModelInfo";
import { loadModel } from "./lib/model";
import { loadRecords, saveRecords } from "./lib/storage";
import type { ChickRecord, ModelStatus } from "./lib/types";

type Tab = "capture" | "records" | "model";

const TITLES: Record<Tab, string> = {
  capture: "Capture chick",
  records: "Records",
  model: "Model & profile",
};

export default function App() {
  const [tab, setTab] = useState<Tab>("capture");
  const [records, setRecords] = useState<ChickRecord[]>(() => loadRecords());
  const [status, setStatus] = useState<ModelStatus>("loading");

  const load = useCallback(() => {
    setStatus("loading");
    loadModel()
      .then(() => setStatus("ready"))
      .catch(() => setStatus("error"));
  }, []);

  useEffect(load, [load]);

  const persist = (next: ChickRecord[]) => {
    const ok = saveRecords(next);
    if (ok) setRecords(next);
    return ok;
  };

  const tabs: { id: Tab; label: string; icon: typeof Camera }[] = [
    { id: "capture", label: "Capture", icon: Camera },
    { id: "records", label: "Records", icon: ListChecks },
    { id: "model", label: "Model", icon: Cpu },
  ];

  return (
    <div className="flex min-h-screen justify-center bg-stone-200">
      <div className="relative flex min-h-screen w-full max-w-md flex-col bg-stone-50 shadow-2xl">
        <header className="sticky top-0 z-20 flex items-center justify-between bg-stone-50/90 px-5 pb-3 pt-5 backdrop-blur">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-amber-400 text-xl shadow">🐥</div>
            <div>
              <h1 className="text-lg font-bold leading-tight text-stone-800">{TITLES[tab]}</h1>
              <p className="text-xs text-stone-500">H&amp;N Supernick · day-old chicks</p>
            </div>
          </div>
          <span
            className={`flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium ${
              status === "ready"
                ? "bg-emerald-100 text-emerald-700"
                : status === "error"
                ? "bg-red-100 text-red-700"
                : "bg-amber-100 text-amber-700"
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                status === "ready" ? "bg-emerald-500" : status === "error" ? "bg-red-500" : "animate-pulse bg-amber-500"
              }`}
            />
            MobileNetV2
          </span>
        </header>

        <main className="flex-1 pb-24">
          {tab === "capture" && (
            <Capture
              records={records}
              modelStatus={status}
              onSave={(r) => persist([r, ...records])}
              onSaved={() => setTab("records")}
            />
          )}
          {tab === "records" && (
            <Records
              records={records}
              onDelete={(id) => persist(records.filter((r) => r.id !== id))}
              onToggleRef={(id) => persist(records.map((r) => (r.id === id ? { ...r, reference: !r.reference } : r)))}
            />
          )}
          {tab === "model" && <ModelInfo status={status} records={records} onRetry={load} />}
        </main>

        <nav className="fixed bottom-0 z-30 w-full max-w-md border-t border-stone-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur">
          <div className="grid grid-cols-3">
            {tabs.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => setTab(id)}
                className={`flex flex-col items-center gap-0.5 py-3 text-xs font-medium ${
                  tab === id ? "text-amber-600" : "text-stone-400"
                }`}
              >
                <Icon className="h-5 w-5" />
                {label}
                {id === "records" && records.length > 0 && (
                  <span className="sr-only">{records.length} records</span>
                )}
              </button>
            ))}
          </div>
        </nav>
      </div>
    </div>
  );
}
