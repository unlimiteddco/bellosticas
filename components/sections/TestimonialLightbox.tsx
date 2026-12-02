"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, ArrowRight, Pause, Play, Volume2, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { useTranslations } from "next-intl";
import { AsteriskIcon } from "@/components/ui/AsteriskIcon";
import type { VideoChapter } from "@/lib/testimonial-media";

export type LightboxVideo = {
  videoSrc?: string;
  posterSrc: string;
  name: string;
  role: string;
  company: string;
  chapters?: VideoChapter[];
};

function formatTime(s: number): string {
  if (!Number.isFinite(s) || s < 0) return "0:00";
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return `${m}:${sec.toString().padStart(2, "0")}`;
}

const pad2 = (n: number) => `0${n}`.slice(-2);

/**
 * Colours of the question panel. Inside the V2 (`#v2-root`) they follow its
 * tokens, light or dark theme included; elsewhere they fall back to the V1 ones.
 */
const PANEL_TOKENS = {
  "--lb-bg": "var(--v2-bg, var(--color-bg))",
  "--lb-hover": "var(--v2-hover, var(--color-surface-2))",
  "--lb-text": "var(--v2-text, var(--color-text))",
  "--lb-muted": "var(--v2-muted, var(--color-text-muted))",
  "--lb-line": "var(--v2-line, var(--color-border))",
  "--lb-accent": "var(--v2-accent, var(--color-accent))",
  "--lb-ease": "var(--v2-ease, cubic-bezier(0.33, 1, 0.68, 1))",
} as CSSProperties;

/** Three little bars that bounce while the active answer is playing. */
function PlayingBars({ playing }: { playing: boolean }) {
  const reduce = useReducedMotion();
  const animate = playing && !reduce;
  return (
    <span className="flex h-3 items-end gap-[2px]" aria-hidden="true">
      {[0, 1, 2].map((i) => (
        <motion.span
          key={i}
          className="block h-full w-[2px] origin-bottom bg-[var(--lb-accent)]"
          initial={false}
          animate={
            animate ? { scaleY: [0.35, 1, 0.5, 0.85, 0.35] } : { scaleY: [0.45, 0.8, 0.6][i] }
          }
          transition={
            animate
              ? { duration: 1.1, repeat: Infinity, ease: "easeInOut", delay: i * 0.18 }
              : { duration: 0.2 }
          }
        />
      ))}
    </span>
  );
}

/**
 * Shared portrait video player for testimonials.
 *  - Starts with sound ON (the click that opens it is the user gesture);
 *    falls back to muted if the browser blocks autoplay-with-audio.
 *  - When the video has chapters, an index of the interview questions sits
 *    next to the video (below it on mobile). Clicking a question jumps to the
 *    answer; the one playing is marked with its own progress bar.
 *  - Keyboard: Tab through the questions, ↑/↓ to move between them,
 *    Space to pause, ←/→ to skip 5 s, Esc to close.
 *  - Plays `videoSrc` if present, else shows the poster + "coming soon".
 */
export function TestimonialLightbox({
  video: videoProp,
  onClose,
}: {
  video: LightboxVideo | null;
  onClose: () => void;
}) {
  const t = useTranslations("videoTestimonial");
  const [portalTarget, setPortalTarget] = useState<HTMLElement | null>(null);
  const [muted, setMuted] = useState(false); // sound ON by default
  const [videoErrored, setVideoErrored] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const cardRef = useRef<HTMLDivElement | null>(null);
  const listRef = useRef<HTMLOListElement | null>(null);
  const stripRef = useRef<HTMLDivElement | null>(null);
  const closeRef = useRef<HTMLButtonElement | null>(null);

  // The video on screen. It outlives `videoProp` for the fade-out on close and
  // is then removed on a timer — not by framer-motion's exit animation, which
  // sometimes never finished and left an invisible layer eating every click.
  const [video, setVideo] = useState<LightboxVideo | null>(null);
  const open = Boolean(videoProp);
  const closing = Boolean(video) && !open;
  useEffect(() => {
    if (videoProp) {
      setVideo(videoProp);
      return;
    }
    const id = window.setTimeout(() => setVideo(null), 260);
    return () => window.clearTimeout(id);
  }, [videoProp]);

  // Render inside the V2 root when there is one, so the panel picks up its
  // tokens and its light/dark theme.
  useEffect(() => setPortalTarget(document.getElementById("v2-root") ?? document.body), []);

  const showVideo = Boolean(video?.videoSrc) && !videoErrored;
  const chapters = video?.chapters ?? [];
  const hasChapters = showVideo && chapters.length > 0;

  // Reset per-video state when a new one opens.
  useEffect(() => {
    setVideoErrored(false);
    setMuted(false);
    setCurrentTime(0);
    setDuration(0);
    setIsPlaying(true);
  }, [video?.videoSrc, video?.posterSrc]);

  /** Stop the sound right away: the card still fades out for a moment, and
   *  some browsers (Safari) keep playing a <video> taken out of the page. */
  const stopVideo = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    v.pause();
    v.muted = true;
  }, []);

  const close = useCallback(() => {
    stopVideo();
    onClose();
  }, [stopVideo, onClose]);

  // Also stop it if the player disappears some other way (route change…).
  useEffect(() => stopVideo, [stopVideo]);

  const togglePlay = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) v.play().catch(() => {});
    else v.pause();
  }, []);

  // Try to play with sound (gesture-allowed); fall back to muted if blocked.
  useEffect(() => {
    if (!open || !video || !showVideo) return;
    const v = videoRef.current;
    if (!v) return;
    let cancelled = false;
    v.muted = false;
    const tryPlay = async () => {
      try {
        await v.play();
      } catch {
        if (cancelled) return;
        v.muted = true;
        setMuted(true);
        try {
          await v.play();
        } catch {
          /* ignore */
        }
      }
    };
    tryPlay();
    return () => {
      cancelled = true;
    };
  }, [open, video, showVideo]);

  // Smooth progress: read the clock every frame while playing (`timeupdate`
  // only fires ~4 times a second, which made the bars move in jumps).
  useEffect(() => {
    if (!open || !isPlaying) return;
    let raf = 0;
    const tick = () => {
      const v = videoRef.current;
      if (v) setCurrentTime(v.currentTime);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [open, isPlaying]);

  const seekTo = useCallback((time: number) => {
    const v = videoRef.current;
    if (!v) return;
    const target = Math.max(0, Math.min(time, Number.isFinite(v.duration) ? v.duration : time));
    v.currentTime = target;
    setCurrentTime(target);
  }, []);

  /** Jump to a question's answer and make sure it plays. */
  const playFrom = useCallback(
    (time: number) => {
      seekTo(time);
      videoRef.current?.play().catch(() => {});
    },
    [seekTo],
  );

  // Esc to close, Space to pause, ←/→ to skip + scroll lock + Lenis pause
  // + focus moves into the dialog and back to the trigger on close.
  useEffect(() => {
    if (!open) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        close();
        return;
      }
      const target = e.target as HTMLElement | null;
      const onControl = target?.closest("button, a, input, textarea, select");
      if ((e.key === " " || e.key === "k") && !onControl) {
        e.preventDefault();
        togglePlay();
      } else if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        const v = videoRef.current;
        if (!v) return;
        e.preventDefault();
        seekTo(v.currentTime + (e.key === "ArrowLeft" ? -5 : 5));
      } else if (e.key === "Tab") {
        // Keep Tab inside the dialog.
        const card = cardRef.current;
        if (!card) return;
        const focusables = Array.from(
          card.querySelectorAll<HTMLElement>("button:not([disabled]), [href]"),
        ).filter((el) => el.offsetParent !== null);
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const lenis = (window as unknown as { __lenis?: { stop: () => void; start: () => void } })
      .__lenis;
    lenis?.stop();
    const focusTimer = window.setTimeout(
      () => closeRef.current?.focus({ preventScroll: true }),
      50,
    );
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
      lenis?.start();
      previouslyFocused?.focus?.({ preventScroll: true });
    };
  }, [open, close, togglePlay, seekTo]);

  const onBarClick = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      const v = videoRef.current;
      if (!v || !duration) return;
      const rect = e.currentTarget.getBoundingClientRect();
      const frac = (e.clientX - rect.left) / rect.width;
      seekTo(frac * duration);
    },
    [duration, seekTo],
  );

  // Active chapter = last one whose start has passed.
  const activeIdx = chapters.reduce((acc, c, i) => (currentTime + 0.25 >= c.time ? i : acc), -1);

  // Keep the active question visible in the (scrollable) list.
  useEffect(() => {
    const list = listRef.current;
    if (!list || activeIdx < 0) return;
    const item = list.children[activeIdx] as HTMLElement | undefined;
    if (!item) return;
    // The <ol> is `relative`, so offsetTop is already measured from it.
    const top = item.offsetTop;
    const bottom = top + item.offsetHeight;
    if (top < list.scrollTop || bottom > list.scrollTop + list.clientHeight) {
      list.scrollTo({ top: Math.max(0, top - 8), behavior: "smooth" });
    }
  }, [activeIdx]);

  // Mobile: slide the question strip so the one playing is the first card.
  useEffect(() => {
    const strip = stripRef.current;
    if (!strip || activeIdx < 0) return;
    const card = strip.children[activeIdx] as HTMLElement | undefined;
    if (!card) return;
    strip.scrollTo({ left: Math.max(0, card.offsetLeft - 16), behavior: "smooth" });
  }, [activeIdx]);

  // ↑/↓/Home/End move focus between the questions.
  const onListKeyDown = useCallback((e: React.KeyboardEvent<HTMLOListElement>) => {
    const keys = ["ArrowUp", "ArrowDown", "Home", "End"];
    if (!keys.includes(e.key)) return;
    const buttons = Array.from(e.currentTarget.querySelectorAll<HTMLButtonElement>("button"));
    const i = buttons.indexOf(document.activeElement as HTMLButtonElement);
    let next = i;
    if (e.key === "ArrowUp") next = Math.max(0, i - 1);
    if (e.key === "ArrowDown") next = Math.min(buttons.length - 1, i + 1);
    if (e.key === "Home") next = 0;
    if (e.key === "End") next = buttons.length - 1;
    e.preventDefault();
    buttons[next]?.focus();
  }, []);

  if (!portalTarget) return null;

  const progress = duration > 0 ? (currentTime / duration) * 100 : 0;
  const chapterEnd = (i: number) => chapters[i + 1]?.time ?? duration;
  const chapterProgress = (i: number) => {
    const start = chapters[i].time;
    const end = chapterEnd(i);
    if (!end || end <= start) return 0;
    return Math.min(1, Math.max(0, (currentTime - start) / (end - start)));
  };

  const unmute = () => {
    const v = videoRef.current;
    setMuted(false);
    if (v) {
      v.muted = false;
      v.play().catch(() => {});
    }
  };

  const node = video && (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: closing ? 0 : 1 }}
      transition={{ duration: 0.22 }}
      onClick={close}
      // Solid dim (no backdrop-filter) — avoids the Chrome backdrop-blur
      // repaint flicker when hovering the controls.
      className={`fixed inset-0 z-[9999] flex items-center justify-center md:p-8 bg-[rgba(10,10,9,0.88)] ${
        hasChapters ? "p-0" : "p-3"
      } ${closing ? "pointer-events-none" : ""}`}
      role="dialog"
      aria-modal="true"
      aria-label={t("watchAria")}
    >
      <motion.div
        ref={cardRef}
        initial={{ opacity: 0, scale: 0.97, y: 12 }}
        animate={closing ? { opacity: 0, scale: 0.97, y: 12 } : { opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: closing ? 0.22 : 0.35, ease: [0.33, 1, 0.68, 1] }}
        onClick={(e) => e.stopPropagation()}
        className={
          hasChapters
            ? // Mobile: full screen, the video takes everything the question strip leaves.
              "relative flex flex-col md:flex-row overflow-hidden bg-[var(--lb-bg)] text-[var(--lb-text)] w-screen h-[100svh] md:w-auto md:h-auto md:max-h-[94svh] font-body"
            : "relative overflow-hidden bg-[#121211] font-body"
        }
        style={{
          ...PANEL_TOKENS,
          boxShadow: "0 30px 80px -20px rgba(0,0,0,0.6)",
          // Own compositing layer → button hovers don't re-raster the shadow.
          transform: "translateZ(0)",
        }}
      >
        {/* ───────────── Video ───────────── */}
        <div
          className={
            hasChapters
              ? "relative min-h-0 flex-1 bg-[#121211] w-full md:flex-none md:shrink-0 md:w-auto md:h-[min(84vh,720px)] md:aspect-[9/16]"
              : "relative bg-[#121211]"
          }
          style={
            hasChapters
              ? undefined
              : { width: "min(380px, 92vw)", aspectRatio: "9 / 16", maxHeight: "84vh" }
          }
        >
          {showVideo ? (
            <video
              ref={videoRef}
              src={video.videoSrc}
              poster={video.posterSrc}
              autoPlay
              muted={muted}
              playsInline
              loop
              onError={() => setVideoErrored(true)}
              onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
              onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
              onPlay={() => setIsPlaying(true)}
              onPause={() => setIsPlaying(false)}
              className="absolute inset-0 w-full h-full object-cover"
            />
          ) : (
            <>
              <img
                src={video.posterSrc}
                alt={video.name}
                className="absolute inset-0 w-full h-full object-cover"
              />
              <div
                className="absolute inset-0 flex flex-col items-center justify-center gap-5 px-6 text-center"
                style={{
                  background: "linear-gradient(to bottom, rgba(29,29,27,0.5), rgba(29,29,27,0.85))",
                }}
              >
                <AsteriskIcon className="w-16 h-16 text-[var(--color-accent)]" />
                <span className="font-mono uppercase text-[11px] tracking-[0.14em] text-white/90">
                  {t("comingSoon")}
                </span>
              </div>
            </>
          )}

          {/* Click anywhere on the video → pause / resume (Reels-style).
                  Mouse/touch only: keyboard users get the play button below. */}
          {showVideo && (
            <div
              className="absolute inset-0 z-10 flex items-center justify-center"
              onClick={togglePlay}
              aria-hidden="true"
            >
              <AnimatePresence>
                {!isPlaying && (
                  <motion.span
                    key="paused"
                    initial={{ opacity: 0, scale: 0.7 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.7 }}
                    transition={{ duration: 0.18 }}
                    className="flex h-16 w-16 items-center justify-center rounded-full bg-white/90 text-[#121211]"
                  >
                    <Play size={20} className="ml-0.5" fill="currentColor" />
                  </motion.span>
                )}
              </AnimatePresence>
            </div>
          )}

          {/* Current question, as the badge on the outside cards. */}
          {hasChapters && activeIdx >= 0 && (
            <span className="pointer-events-none absolute left-4 top-4 z-20 hidden max-w-[calc(100%-72px)] md:inline-flex items-center gap-1.5 bg-black/55 px-2 py-1 font-mono text-[10px] uppercase tracking-[0.12em] text-white md:left-5 md:top-5">
              <span className="text-white/60">{pad2(activeIdx + 1)}</span>
              <span className="truncate">{t(`chapters.${chapters[activeIdx].topic}.topic`)}</span>
            </span>
          )}

          {/* Close */}
          <button
            ref={closeRef}
            type="button"
            onClick={close}
            aria-label={t("closeAria")}
            className="absolute top-3 right-3 z-30 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-[#121211] transition-colors duration-200 hover:bg-[var(--lb-accent)] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lb-accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-black md:top-4 md:right-4"
          >
            <X size={16} strokeWidth={2.25} />
          </button>

          {/* Bottom control bar. Click-through (pointer-events-none) so taps
                  on the video toggle play/pause; only the controls catch clicks. */}
          <div className="absolute inset-x-0 bottom-0 z-20 flex flex-col gap-3 bg-gradient-to-t from-black/85 via-black/30 to-transparent px-4 pb-4 pt-16 pointer-events-none md:px-5">
            {/* Name + role. With questions, on desktop it lives in the side panel. */}
            <div className={`flex flex-col gap-0.5 text-white ${hasChapters ? "md:hidden" : ""}`}>
              <span className="text-[15px] font-medium truncate">{video.name}</span>
              <span className="text-[13px] text-white/70 truncate">
                {video.role} · {video.company}
              </span>
            </div>

            {showVideo && (
              <>
                {/* Timeline — one segment per question when there are chapters. */}
                <div
                  onClick={onBarClick}
                  className="relative h-4 flex items-center cursor-pointer group/bar pointer-events-auto"
                  aria-hidden="true"
                >
                  {hasChapters && duration > 0 ? (
                    <div className="absolute inset-x-0 flex h-[3px] gap-[3px] transition-[height] duration-200 group-hover/bar:h-[5px]">
                      {chapters.map((c, i) => {
                        const width = ((chapterEnd(i) - c.time) / duration) * 100;
                        return (
                          <span
                            key={i}
                            className="relative h-full overflow-hidden bg-white/25"
                            style={{ width: `${width}%` }}
                          >
                            <span
                              className="absolute inset-0 origin-left bg-[var(--lb-accent)]"
                              style={{ transform: `scaleX(${chapterProgress(i)})` }}
                            />
                          </span>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="absolute inset-x-0 h-[3px] overflow-hidden bg-white/25">
                      <div
                        className="absolute inset-0 origin-left bg-[var(--lb-accent)]"
                        style={{ transform: `scaleX(${progress / 100})` }}
                      />
                    </div>
                  )}
                  {/* Playhead */}
                  <div
                    className="absolute h-3 w-3 -translate-x-1/2 rounded-full bg-white shadow-[0_2px_6px_rgba(0,0,0,0.4)] transition-transform group-hover/bar:scale-110"
                    style={{ left: `${progress}%` }}
                  />
                </div>

                {/* Play/pause + time + (only-when-muted) unmute helper */}
                <div className="flex items-center justify-between min-h-[24px]">
                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={togglePlay}
                      aria-label={isPlaying ? t("pauseAria") : t("playAria")}
                      className="pointer-events-auto -ml-1 flex h-7 w-7 items-center justify-center text-white transition-colors hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lb-accent)]"
                    >
                      {isPlaying ? (
                        <Pause size={14} fill="currentColor" strokeWidth={0} />
                      ) : (
                        <Play size={14} className="ml-0.5" fill="currentColor" strokeWidth={0} />
                      )}
                    </button>
                    <span className="font-mono text-[10px] tracking-[0.06em] text-white/70 tabular-nums">
                      {formatTime(currentTime)} / {formatTime(duration)}
                    </span>
                  </div>
                  {/* Shown ONLY if the browser blocked autoplay-with-sound. */}
                  {muted && (
                    <button
                      type="button"
                      onClick={unmute}
                      aria-label={t("unmuteAria")}
                      className="pointer-events-auto inline-flex items-center gap-1.5 bg-[var(--lb-accent)] px-2 py-1 font-mono text-[10px] uppercase tracking-[0.12em] text-white transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                    >
                      <Volume2 size={11} />
                      {t("unmuteShort")}
                    </button>
                  )}
                </div>
              </>
            )}
          </div>
        </div>

        {/* ───────────── Questions ───────────── */}
        {hasChapters && (
          <aside
            className="hidden min-h-0 flex-1 flex-col md:flex md:w-[380px] lg:w-[420px] md:h-[min(84vh,720px)] md:border-l border-[var(--lb-line)]"
            aria-label={t("questionsAria")}
          >
            {/* Header */}
            <div className="shrink-0 border-b border-[var(--lb-line)] px-5 pb-4 pt-4 md:px-7 md:pb-6 md:pt-7">
              <div className="flex items-center justify-between gap-4 font-mono text-[10px] uppercase leading-none tracking-[0.14em] text-[var(--lb-muted)] md:text-[11px]">
                <span>{t("interviewLabel")}</span>
                <span className="tabular-nums">
                  {t("questionsCount", { count: chapters.length })}
                </span>
              </div>
              <div className="mt-3 flex flex-col md:mt-5">
                <span className="text-[20px] font-medium leading-[1.2] tracking-[-0.01em] md:text-[24px]">
                  {video.name}
                </span>
                <span className="mt-0.5 truncate text-[13px] text-[var(--lb-muted)]">
                  {video.role} · {video.company}
                </span>
              </div>
            </div>

            {/* Question index */}
            <ol
              ref={listRef}
              onKeyDown={onListKeyDown}
              className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain"
              data-lenis-prevent
            >
              {chapters.map((c, i) => {
                const active = i === activeIdx;
                const past = i < activeIdx;
                const question = t(`chapters.${c.topic}.question`);
                return (
                  <li
                    key={`${c.topic}-${c.time}`}
                    className="relative border-b border-[var(--lb-line)]"
                  >
                    <button
                      type="button"
                      onClick={() => playFrom(c.time)}
                      aria-current={active ? "step" : undefined}
                      aria-label={t("jumpToAria", { question })}
                      className={`group relative grid w-full grid-cols-[26px_1fr_auto] items-start gap-x-3 px-5 py-4 text-left transition-colors duration-200 ease-[var(--lb-ease)] focus-visible:bg-[var(--lb-hover)] focus-visible:outline-none md:px-7 md:py-5 ${
                        active ? "bg-[var(--lb-hover)]" : "hover:bg-[var(--lb-hover)]"
                      }`}
                    >
                      {/* Red rail on the active question — slides between rows. */}
                      {active && (
                        <motion.span
                          layoutId="testimonial-active-rail"
                          className="absolute bottom-0 left-0 top-0 w-[2px] bg-[var(--lb-accent)]"
                          transition={{ type: "spring", stiffness: 420, damping: 38 }}
                        />
                      )}

                      <span
                        className={`pt-[3px] font-mono text-[11px] leading-none tabular-nums transition-colors ${
                          active ? "text-[var(--lb-accent)]" : "text-[var(--lb-muted)]"
                        }`}
                      >
                        {pad2(i + 1)}
                      </span>

                      <span className="flex min-w-0 flex-col gap-1.5">
                        <span
                          className={`font-mono text-[10px] uppercase leading-none tracking-[0.12em] transition-colors ${
                            active ? "text-[var(--lb-accent)]" : "text-[var(--lb-muted)]"
                          }`}
                        >
                          {t(`chapters.${c.topic}.topic`)}
                        </span>
                        <span
                          className={`text-[16px] leading-[1.35] tracking-[-0.01em] transition-colors md:text-[17px] ${
                            active
                              ? "font-medium text-[var(--lb-text)]"
                              : past
                                ? "text-[var(--lb-muted)]"
                                : "text-[var(--lb-text)]"
                          }`}
                        >
                          {question}
                        </span>
                      </span>

                      <span className="flex h-[14px] items-center pt-[1px]">
                        {active ? (
                          <PlayingBars playing={isPlaying} />
                        ) : (
                          <span className="font-mono text-[10.5px] leading-none text-[var(--lb-muted)] tabular-nums">
                            {formatTime(c.time)}
                          </span>
                        )}
                      </span>

                      {/* Progress of the answer being played */}
                      {active && (
                        <span
                          className="absolute bottom-[-1px] left-0 right-0 h-[2px] overflow-hidden"
                          aria-hidden="true"
                        >
                          <span
                            className="absolute inset-0 origin-left bg-[var(--lb-accent)]"
                            style={{ transform: `scaleX(${chapterProgress(i)})` }}
                          />
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ol>

            {/* Hint */}
            <p className="hidden shrink-0 items-center gap-2 border-t border-[var(--lb-line)] px-7 py-4 text-[13px] text-[var(--lb-muted)] md:flex">
              <span className="text-[var(--lb-accent)]">→</span>
              {t("questionsHint")}
            </p>
          </aside>
        )}

        {/* ───────────── Questions, mobile ─────────────
            A strip of cards under the video, one question at a time: the next
            one peeks in so you can tell there are more, and the arrows jump to
            the previous / next answer. */}
        {hasChapters && (
          <nav
            className="shrink-0 border-t border-[var(--lb-line)] bg-[var(--lb-bg)] pb-[env(safe-area-inset-bottom)] md:hidden"
            aria-label={t("questionsAria")}
          >
            <div className="flex items-center justify-between gap-3 px-4 pt-3">
              <span className="font-mono text-[10px] uppercase leading-none tracking-[0.14em] text-[var(--lb-muted)] tabular-nums">
                {t("questionOf", {
                  current: pad2(Math.max(activeIdx, 0) + 1),
                  total: pad2(chapters.length),
                })}
              </span>
              <span className="flex gap-1.5">
                {[-1, 1].map((dir) => {
                  const target = activeIdx + dir;
                  const disabled = target < 0 || target >= chapters.length;
                  const Icon = dir < 0 ? ArrowLeft : ArrowRight;
                  return (
                    <button
                      key={dir}
                      type="button"
                      disabled={disabled}
                      onClick={() => playFrom(chapters[target].time)}
                      aria-label={dir < 0 ? t("prevQuestionAria") : t("nextQuestionAria")}
                      className="flex h-8 w-8 items-center justify-center border border-[var(--lb-line)] text-[var(--lb-text)] transition-colors hover:bg-[var(--lb-hover)] disabled:opacity-30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lb-accent)]"
                    >
                      <Icon size={14} />
                    </button>
                  );
                })}
              </span>
            </div>

            <div
              ref={stripRef}
              className="relative flex snap-x snap-mandatory scroll-px-4 gap-2 overflow-x-auto overscroll-x-contain px-4 pb-4 pt-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
              data-lenis-prevent
            >
              {chapters.map((c, i) => {
                const active = i === activeIdx;
                const question = t(`chapters.${c.topic}.question`);
                return (
                  <button
                    key={`${c.topic}-${c.time}`}
                    type="button"
                    onClick={() => playFrom(c.time)}
                    aria-current={active ? "step" : undefined}
                    aria-label={t("jumpToAria", { question })}
                    className={`relative flex w-[78%] shrink-0 snap-start flex-col gap-1.5 overflow-hidden border px-3.5 pb-3.5 pt-3 text-left transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lb-accent)] ${
                      active
                        ? "border-[var(--lb-accent)] bg-[var(--lb-hover)]"
                        : "border-[var(--lb-line)]"
                    }`}
                  >
                    <span className="flex items-center justify-between gap-2">
                      <span
                        className={`font-mono text-[10px] uppercase leading-none tracking-[0.12em] ${
                          active ? "text-[var(--lb-accent)]" : "text-[var(--lb-muted)]"
                        }`}
                      >
                        {pad2(i + 1)} · {t(`chapters.${c.topic}.topic`)}
                      </span>
                      {active ? (
                        <PlayingBars playing={isPlaying} />
                      ) : (
                        <span className="font-mono text-[10px] leading-none text-[var(--lb-muted)] tabular-nums">
                          {formatTime(c.time)}
                        </span>
                      )}
                    </span>
                    <span
                      className={`line-clamp-2 text-[15px] leading-[1.3] tracking-[-0.01em] ${
                        active ? "font-medium text-[var(--lb-text)]" : "text-[var(--lb-text)]/80"
                      }`}
                    >
                      {question}
                    </span>
                    {active && (
                      <span className="absolute inset-x-0 bottom-0 h-[2px]" aria-hidden="true">
                        <span
                          className="absolute inset-0 origin-left bg-[var(--lb-accent)]"
                          style={{ transform: `scaleX(${chapterProgress(i)})` }}
                        />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </nav>
        )}
      </motion.div>
    </motion.div>
  );

  return node ? createPortal(node, portalTarget) : null;
}
