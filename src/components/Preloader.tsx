"use client";
import { useCallback, useEffect, useRef, useState } from "react";

/**
 * IM MATCH 2026 intro preloader: plays /preloader.mp4 on a white overlay.
 *
 * - Visible in the server HTML, so it shows on first paint (no flash of content, no hydration mismatch).
 * - Plays once per browser session; later loads are hidden before paint (bootScript in layout.tsx).
 * - Video plays at 1.25x. When it finishes (or on Skip / Esc / timeout) the overlay lifts away
 *   (fade + slide up) while the site eases in underneath, instead of snapping.
 * - Replay anywhere with: window.dispatchEvent(new Event("im:replay-preloader")).
 * - Disable with NEXT_PUBLIC_ENABLE_PRELOADER=false.
 */
const ENABLED = process.env.NEXT_PUBLIC_ENABLE_PRELOADER !== "false";
const PLAYBACK_RATE = 1.25;
const MAX_MS = 5600;
const EXIT_MS = 750;
export const REPLAY_EVENT = "im:replay-preloader";

export function Preloader() {
  const video = useRef<HTMLVideoElement>(null);
  const closing = useRef(false);
  const [phase, setPhase] = useState<"show" | "exit" | "gone">("show");
  const [run, setRun] = useState(0); // increments on replay

  const close = useCallback(() => {
    if (closing.current) return;
    closing.current = true;
    const root = document.documentElement;
    root.dataset.reveal = "1"; // starts the site's entrance animation (see globals.css)
    setPhase("exit");
    try {
      sessionStorage.setItem("im-preloaded", "1");
    } catch {}
    setTimeout(() => {
      setPhase("gone");
      root.dataset.preloaded = "1";
      delete root.dataset.reveal;
    }, EXIT_MS);
  }, []);

  // Start (and restart on replay) playback.
  useEffect(() => {
    if (!ENABLED) return;
    if (run === 0 && document.documentElement.dataset.preloaded) return; // already played this session
    closing.current = false;
    const v = video.current;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let timer = setTimeout(close, reduced ? 700 : MAX_MS);
    if (v && !reduced) {
      v.currentTime = 0;
      v.defaultPlaybackRate = PLAYBACK_RATE;
      v.playbackRate = PLAYBACK_RATE;
      const onTime = () => v.duration && v.currentTime > v.duration - 0.15 && close();
      v.addEventListener("ended", close, { once: true });
      v.addEventListener("error", close, { once: true });
      v.addEventListener("timeupdate", onTime);
      v.play()
        .then(() => (v.playbackRate = PLAYBACK_RATE))
        .catch(() => {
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
      closing.current = false;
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
  const exiting = phase === "exit";

  return (
    <div
      id="im-preloader"
      role="dialog"
      aria-label="Loading IM MATCH 2026"
      className={`fixed inset-0 z-[1000] flex flex-col items-center justify-center gap-4 bg-white px-6 will-change-transform ${
        exiting ? "pointer-events-none -translate-y-6 opacity-0" : "translate-y-0 opacity-100"
      }`}
      style={{
        transition: `opacity ${EXIT_MS}ms cubic-bezier(0.4, 0, 0.2, 1), transform ${EXIT_MS}ms cubic-bezier(0.4, 0, 0.2, 1)`,
      }}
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
        className={`h-auto max-h-[70dvh] w-full max-w-lg object-contain transition-transform duration-700 ease-out ${exiting ? "scale-95" : "scale-100"}`}
      />
      <div className={`flex items-center gap-4 transition-opacity duration-300 ${exiting ? "opacity-0" : "opacity-100"}`}>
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