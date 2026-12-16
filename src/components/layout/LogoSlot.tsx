"use client";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { ImageIcon } from "lucide-react";

/** Shows /public/logos/<file> if present, otherwise a labelled placeholder slot. */
export function LogoSlot({ label, src }: { label: string; src: string }) {
  const [missing, setMissing] = useState(false);
  const ref = useRef<HTMLImageElement>(null);
  // The image may fail before hydration attaches onError — check once mounted.
  useEffect(() => {
    const img = ref.current;
    if (img && img.complete && img.naturalWidth === 0) setMissing(true);
  }, []);
  return (
    <div className="flex flex-col items-center gap-2">
      {missing ? (
        <div className="grid h-16 w-16 place-items-center rounded-2xl border-2 border-dashed border-line text-muted">
          <ImageIcon className="h-6 w-6" />
        </div>
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img ref={ref} src={src} alt={`${label} logo`} className="h-16 w-auto max-w-[120px] object-contain" onError={() => setMissing(true)} />
      )}
      <span className="text-[11px] font-semibold uppercase tracking-wider text-muted">{label}</span>
    </div>
  );
}

export function Year() {
  const y = useSyncExternalStore(
    () => () => {},
    () => new Date().getFullYear(),
    () => null
  );
  return <>{y ?? ""}</>;
}
