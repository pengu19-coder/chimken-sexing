import { useCallback, useEffect, useRef, useState } from "react";
import { Camera as CamIcon, ImagePlus, SwitchCamera } from "lucide-react";
import { toSquare } from "../lib/analysis";
import type { ShotType } from "../lib/types";

interface Props {
  shot: ShotType;
  onCapture: (square: HTMLCanvasElement) => void;
}

function Guide({ shot }: { shot: ShotType }) {
  return (
    <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 100 100" preserveAspectRatio="none">
      <defs>
        <mask id="m">
          <rect width="100" height="100" fill="white" />
          {shot === "face" ? (
            <ellipse cx="50" cy="50" rx="36" ry="36" fill="black" />
          ) : (
            <rect x="10" y="10" width="80" height="80" rx="6" fill="black" />
          )}
        </mask>
      </defs>
      <rect width="100" height="100" fill="rgba(0,0,0,.45)" mask="url(#m)" />
      {shot === "face" ? (
        <>
          <ellipse cx="50" cy="50" rx="36" ry="36" fill="none" stroke="#fbbf24" strokeWidth=".7" strokeDasharray="2 1.5" />
          <line x1="50" y1="40" x2="50" y2="60" stroke="#fbbf2480" strokeWidth=".3" />
          <line x1="40" y1="50" x2="60" y2="50" stroke="#fbbf2480" strokeWidth=".3" />
        </>
      ) : (
        <rect x="10" y="10" width="80" height="80" rx="6" fill="none" stroke="#fbbf24" strokeWidth=".7" strokeDasharray="2 1.5" />
      )}
    </svg>
  );
}

export default function Camera({ shot, onCapture }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [facing, setFacing] = useState<"environment" | "user">("environment");
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const stop = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  };

  useEffect(() => {
    let cancelled = false;
    setReady(false);
    setError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setError("Camera not available in this browser. Use the upload button instead.");
      return;
    }
    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: facing, width: { ideal: 1280 }, height: { ideal: 1280 } }, audio: false })
      .then((s) => {
        if (cancelled) {
          s.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = s;
        const v = videoRef.current;
        if (v) {
          v.srcObject = s;
          v.play().catch(() => {});
        }
      })
      .catch(() => setError("Camera permission denied or unavailable. You can upload a photo instead."));
    return () => {
      cancelled = true;
      stop();
    };
  }, [facing]);

  const snap = useCallback(() => {
    const v = videoRef.current;
    if (!v || !v.videoWidth) return;
    onCapture(toSquare(v, v.videoWidth, v.videoHeight, 224));
  }, [onCapture]);

  const onFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const img = new Image();
    img.onload = () => {
      onCapture(toSquare(img, img.naturalWidth, img.naturalHeight, 224));
      URL.revokeObjectURL(img.src);
    };
    img.src = URL.createObjectURL(f);
    e.target.value = "";
  };

  return (
    <div>
      <div className="relative aspect-square w-full overflow-hidden rounded-3xl bg-stone-900 shadow-lg">
        {!error && (
          <video
            ref={videoRef}
            playsInline
            muted
            onLoadedMetadata={() => setReady(true)}
            className="absolute inset-0 h-full w-full object-cover"
          />
        )}
        {error && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-8 text-center text-stone-200">
            <CamIcon className="h-10 w-10 text-amber-400" />
            <p className="text-sm">{error}</p>
          </div>
        )}
        {ready && !error && <Guide shot={shot} />}
        {!ready && !error && (
          <div className="absolute inset-0 flex items-center justify-center text-sm text-stone-300">Starting camera…</div>
        )}
      </div>

      <div className="mt-5 flex items-center justify-between px-4">
        <button
          onClick={() => fileRef.current?.click()}
          className="flex h-12 w-12 items-center justify-center rounded-full bg-white text-stone-700 shadow ring-1 ring-stone-200 active:scale-95"
          aria-label="Upload photo"
        >
          <ImagePlus className="h-5 w-5" />
        </button>
        <button
          onClick={snap}
          disabled={!ready || !!error}
          className="flex h-20 w-20 items-center justify-center rounded-full bg-amber-400 ring-4 ring-amber-200 shadow-lg transition active:scale-95 disabled:opacity-40"
          aria-label="Capture"
        >
          <span className="h-14 w-14 rounded-full border-4 border-white" />
        </button>
        <button
          onClick={() => setFacing((f) => (f === "environment" ? "user" : "environment"))}
          className="flex h-12 w-12 items-center justify-center rounded-full bg-white text-stone-700 shadow ring-1 ring-stone-200 active:scale-95"
          aria-label="Switch camera"
        >
          <SwitchCamera className="h-5 w-5" />
        </button>
        <input ref={fileRef} type="file" accept="image/*" capture="environment" hidden onChange={onFile} />
      </div>
    </div>
  );
}
