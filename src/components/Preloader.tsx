"use client";
import { useCallback, useEffect, useRef, useState } from "react";

/**
 * IM MATCH 2026 intro preloader (Stitch design): plays /preloader.mp4 on a white overlay.
 *
 * - Rendered visible in the server HTML, so it shows on first paint (no flash of content and no
 *   hydration mismatch). The page hydrates and loads underneath it.
 * - Plays once per browser session; later loads are hidden before paint (bootScript in layout.tsx).
 * - Mounted once in the root layout, so client-side route changes never re-show it.
 * - Closes when the video ends, on "Skip"/Esc, or after MAX_MS. Reduced motion gets a short poster.
 * - Replay anywhere with: window.dispatchEvent(new Event("im:replay-preloader")).
 * - Disable with NEXT_PUBLIC_ENABLE_PRELOADER=false.
 */
const ENABLED = process.env.NEXT_PUBLIC_ENABLE_PRELOADER !== "false";
const MAX_MS = 7000;
const FADE_MS = 220;
export const REPLAY_EVENT = "im:replay-preloader";

export function Preloader() {
  const video = useRef<HTMLVideoElement>(null);
  const [phase, setPhase] = useState<"show" | "fade" | "gone">("show");
  const [run, setRun] = useState(0); // increments on replay

  const close = useCallback(() => {
    setPhase((p) => (p === "show" ? "fade" : p));
    try {
      sessionStorage.setItem("im-preloaded", "1");
    } catch {}
    setTimeout(() => {
      setPhase("gone");
      document.documentElement.dataset.preloaded = "1";
    }, FADE_MS);
  }, []);

  // Start (and restart on replay) playback.
  useEffect(() => {
    if (!ENABLED) return;
    if (run === 0 && document.documentElement.dataset.preloaded) return; // already played this session
    const v = video.current;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let timer = setTimeout(close, reduced ? 900 : MAX_MS);
    if (v && !reduced) {
      v.currentTime = 0;
      const onTime = () => v.duration && v.currentTime > v.duration - 0.2 && close();
      v.addEventListener("ended", close, { once: true });
      v.addEventListener("error", close, { once: true });
      v.addEventListener("timeupdate", onTime);
      v.play().catch(() => {
        clearTimeout(timer);
        timer = setTimeout(close, 1200); // autoplay blocked: show the poster briefly
      });
      return () => {
        clearTimeout(timer);
        v.removeEventListener("timeupdate", onTime);
      };
    }
    return () => clearTimeout(timer);
  }, [run, close]);

  // Esc to skip, and listen for replay requests (the "Intro" button on Live Score).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    const onReplay = () => {
      delete document.documentElement.dataset.preloaded;
      setPhase("show");
      setRun((r) => r + 1);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener(REPLAY_EVENT, onReplay);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener(REPLAY_EVENT, onReplay);
    };
  }, [close]);

  if (!ENABLED || phase === "gone") return null;

  return (
    <div
      id="im-preloader"
      role="dialog"
      aria-label="Loading IM MATCH 2026"
      className={`fixed inset-0 z-[1000] flex flex-col items-center justify-center gap-4 bg-white px-6 transition-opacity ease-out ${
        phase === "fade" ? "pointer-events-none opacity-0" : "opacity-100"
      }`}
      style={{ transitionDuration: `${FADE_MS}ms` }}
    >
      <video
        key={run}
        ref={video}
        src="/preloader.mp4"
        poster="/preloader-poster.jpg"
        muted
        playsInline
        preload="auto"
        aria-hidden
        className="h-auto max-h-[70dvh] w-full max-w-lg object-contain"
      />
      <div className="flex items-center gap-4">
        <span className="text-label-sm font-semibold uppercase text-royal-blue">Loading Live Scorecard…</span>
        <button
          type="button"
          onClick={close}
          className="rounded-sm border border-outline-strong px-3 py-1 text-label-sm font-semibold text-muted transition-colors hover:text-royal-blue"
        >
          Skip
        </button>
      </div>
    </div>
  );
}
