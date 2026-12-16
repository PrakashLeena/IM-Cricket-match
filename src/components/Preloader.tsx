"use client";
import { useEffect, useRef, useState } from "react";

/**
 * Intro preloader: plays /preloader.mp4 (the IM MATCH logo build) once per browser session.
 *
 * - Rendered as a sibling overlay, never a wrapper, so the page hydrates and loads underneath.
 * - Hidden before first paint on later visits in the session (see bootScript in layout.tsx).
 * - Mounted once in the root layout, so client-side route changes never show it again.
 * - Tap / "Skip" dismisses it; it also closes when the video ends or after MAX_MS.
 * - Disable with NEXT_PUBLIC_ENABLE_PRELOADER=false.
 */
const ENABLED = process.env.NEXT_PUBLIC_ENABLE_PRELOADER !== "false";
const MAX_MS = 7000;
const FADE_MS = 600;

export function Preloader() {
  const video = useRef<HTMLVideoElement>(null);
  const [phase, setPhase] = useState<"show" | "fade" | "gone">("show");

  useEffect(() => {
    if (!ENABLED) return;
    const root = document.documentElement;
    if (root.dataset.preloaded) return; // already played this session (CSS hides it)

    let done = false;
    const close = () => {
      if (done) return;
      done = true;
      try {
        sessionStorage.setItem("im-preloaded", "1");
      } catch {}
      setPhase("fade");
      setTimeout(() => {
        setPhase("gone");
        root.dataset.preloaded = "1";
      }, FADE_MS);
    };

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const v = video.current;
    let timer = setTimeout(close, reduced ? 900 : MAX_MS);
    if (v && !reduced) {
      v.addEventListener("ended", close, { once: true });
      v.addEventListener("error", close, { once: true });
      // Hold the final logo frame briefly, then fade.
      v.addEventListener("timeupdate", () => v.duration && v.currentTime > v.duration - 0.25 && close());
      v.play().catch(() => {
        clearTimeout(timer);
        timer = setTimeout(close, 1200); // autoplay blocked: show the poster briefly
      });
    }
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    (window as unknown as { __closePreloader?: () => void }).__closePreloader = close;
    return () => {
      clearTimeout(timer);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  if (!ENABLED || phase === "gone") return null;

  return (
    <div
      id="im-preloader"
      role="presentation"
      onClick={() => (window as unknown as { __closePreloader?: () => void }).__closePreloader?.()}
      className={`fixed inset-0 z-[1000] flex cursor-pointer flex-col items-center justify-center bg-white transition-opacity ease-out ${
        phase === "fade" ? "pointer-events-none opacity-0" : "opacity-100"
      }`}
      style={{ transitionDuration: `${FADE_MS}ms` }}
    >
      <video
        ref={video}
        src="/preloader.mp4"
        poster="/preloader-poster.jpg"
        muted
        playsInline
        preload="auto"
        aria-hidden
        className="h-auto w-[min(92vw,960px)] max-h-[70dvh] object-contain"
      />
      <span className="absolute bottom-[max(1.5rem,env(safe-area-inset-bottom))] text-xs font-semibold uppercase tracking-[0.3em] text-slate-400">
        Tap to skip
      </span>
    </div>
  );
}
