"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Pause, Play, Volume2, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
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

/** Three little bars that bounce while the active answer is playing. */
function PlayingBars({ playing }: { playing: boolean }) {
  const reduce = useReducedMotion();
  const animate = playing && !reduce;
  return (
    <span className="flex h-3 items-end gap-[2px]" aria-hidden="true">
      {[0, 1, 2].map((i) => (
        <motion.span
          key={i}
          className="block w-[2px] h-full rounded-full bg-[var(--color-accent)] origin-bottom"
          initial={false}
          animate={
            animate
              ? { scaleY: [0.35, 1, 0.5, 0.85, 0.35] }
              : { scaleY: [0.45, 0.8, 0.6][i] }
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
  video,
  onClose,
}: {
  video: LightboxVideo | null;
  onClose: () => void;
}) {
  const t = useTranslations("videoTestimonial");
  const [mounted, setMounted] = useState(false);
  const [muted, setMuted] = useState(false); // sound ON by default
  const [videoErrored, setVideoErrored] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const cardRef = useRef<HTMLDivElement | null>(null);
  const listRef = useRef<HTMLOListElement | null>(null);
  const closeRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => setMounted(true), []);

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

  const togglePlay = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) v.play().catch(() => {});
    else v.pause();
  }, []);

  // Try to play with sound (gesture-allowed); fall back to muted if blocked.
  useEffect(() => {
    if (!video || !showVideo) return;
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
  }, [video, showVideo]);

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
    if (!video) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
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
    const lenis = (
      window as unknown as { __lenis?: { stop: () => void; start: () => void } }
    ).__lenis;
    lenis?.stop();
    const focusTimer = window.setTimeout(() => closeRef.current?.focus({ preventScroll: true }), 50);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
      lenis?.start();
      previouslyFocused?.focus?.({ preventScroll: true });
    };
  }, [video, onClose, togglePlay, seekTo]);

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
  const activeIdx = chapters.reduce(
    (acc, c, i) => (currentTime + 0.25 >= c.time ? i : acc),
    -1,
  );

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

  if (!mounted) return null;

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

  const node = (
    <AnimatePresence>
      {video && (
        <motion.div
          key="testimonial-lightbox"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          onClick={onClose}
          // Solid dim (no backdrop-filter) — avoids the Chrome backdrop-blur
          // repaint flicker when hovering the controls.
          className="fixed inset-0 z-[9999] flex items-center justify-center p-3 md:p-8 bg-[rgba(20,20,19,0.86)]"
          role="dialog"
          aria-modal="true"
          aria-label={t("watchAria")}
        >
          <motion.div
            ref={cardRef}
            initial={{ opacity: 0, scale: 0.96, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 16 }}
            transition={{ duration: 0.35, ease: [0.4, 0, 0.2, 1] }}
            onClick={(e) => e.stopPropagation()}
            className={
              hasChapters
                ? "relative flex flex-col md:flex-row overflow-hidden rounded-3xl bg-[var(--color-bg)] w-[min(420px,94vw)] md:w-auto max-h-[94svh]"
                : "relative overflow-hidden rounded-3xl bg-[var(--color-text)]"
            }
            style={{
              boxShadow: "0 30px 80px -20px rgba(0,0,0,0.6)",
              // Own compositing layer → button hovers don't re-raster the shadow.
              transform: "translateZ(0)",
            }}
          >
            {/* ───────────── Video ───────────── */}
            <div
              className={
                hasChapters
                  ? "relative shrink-0 bg-[var(--color-text)] w-full h-[min(54svh,560px)] md:w-auto md:h-[min(84vh,720px)] md:aspect-[9/16]"
                  : "relative bg-[var(--color-text)]"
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
                      background:
                        "linear-gradient(to bottom, rgba(29,29,27,0.5), rgba(29,29,27,0.85))",
                    }}
                  >
                    <AsteriskIcon className="w-16 h-16 text-[var(--color-accent)]" />
                    <span
                      className="font-body uppercase text-[11px] text-[var(--color-bg)]/90"
                      style={{ letterSpacing: "0.18em" }}
                    >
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
                        className="flex h-16 w-16 items-center justify-center rounded-full bg-[var(--color-bg)]/95 shadow-[0_8px_24px_-8px_rgba(0,0,0,0.5)]"
                      >
                        <Play size={24} className="ml-1 text-[var(--color-text)]" fill="currentColor" />
                      </motion.span>
                    )}
                  </AnimatePresence>
                </div>
              )}

              {/* Close */}
              <button
                ref={closeRef}
                type="button"
                onClick={onClose}
                aria-label={t("closeAria")}
                className="absolute top-3 right-3 z-30 w-9 h-9 rounded-full bg-[var(--color-bg)]/90 flex items-center justify-center hover:bg-[var(--color-bg)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent)]"
              >
                <X size={16} className="text-[var(--color-text)]" strokeWidth={2.5} />
              </button>

              {/* Bottom control bar. Click-through (pointer-events-none) so taps
                  on the video toggle play/pause; only the controls catch clicks. */}
              <div
                className="absolute inset-x-0 bottom-0 z-20 px-4 pt-16 pb-4 flex flex-col gap-3 pointer-events-none"
                style={{
                  background:
                    "linear-gradient(to top, rgba(20,20,19,0.92), rgba(20,20,19,0.4) 55%, rgba(20,20,19,0))",
                }}
              >
                {/* Name + role — lives in the question panel when there is one. */}
                {!hasChapters && (
                  <div className="flex flex-col gap-0.5">
                    <span className="font-body text-[15px] font-semibold text-[var(--color-bg)] truncate">
                      {video.name}
                    </span>
                    <span
                      className="font-body uppercase text-[10px] text-[var(--color-bg)]/70 truncate"
                      style={{ letterSpacing: "0.16em" }}
                    >
                      {video.role} · {video.company}
                    </span>
                  </div>
                )}

                {showVideo && (
                  <>
                    {/* Timeline — one segment per question when there are chapters. */}
                    <div
                      onClick={onBarClick}
                      className="relative h-4 flex items-center cursor-pointer group/bar pointer-events-auto"
                      aria-hidden="true"
                    >
                      {hasChapters && duration > 0 ? (
                        <div className="absolute inset-x-0 flex h-[3px] gap-[3px]">
                          {chapters.map((c, i) => {
                            const width = ((chapterEnd(i) - c.time) / duration) * 100;
                            return (
                              <span
                                key={i}
                                className="relative h-full rounded-full bg-white/25 overflow-hidden transition-[height] group-hover/bar:h-[5px] self-center"
                                style={{ width: `${width}%` }}
                              >
                                <span
                                  className="absolute inset-y-0 left-0 bg-[var(--color-accent)]"
                                  style={{ width: `${chapterProgress(i) * 100}%` }}
                                />
                              </span>
                            );
                          })}
                        </div>
                      ) : (
                        <>
                          <div className="absolute inset-x-0 h-[3px] rounded-full bg-white/25" />
                          <div
                            className="absolute left-0 h-[3px] rounded-full bg-[var(--color-accent)]"
                            style={{ width: `${progress}%` }}
                          />
                        </>
                      )}
                      {/* Playhead */}
                      <div
                        className="absolute w-3 h-3 rounded-full bg-white shadow-[0_2px_6px_rgba(0,0,0,0.4)] -translate-x-1/2 transition-transform group-hover/bar:scale-110"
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
                          className="pointer-events-auto -ml-1 flex h-7 w-7 items-center justify-center rounded-full text-[var(--color-bg)] hover:bg-white/15 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent)]"
                        >
                          {isPlaying ? (
                            <Pause size={14} fill="currentColor" strokeWidth={0} />
                          ) : (
                            <Play size={14} className="ml-0.5" fill="currentColor" strokeWidth={0} />
                          )}
                        </button>
                        <span className="font-mono text-[10px] text-[var(--color-bg)]/70 tabular-nums">
                          {formatTime(currentTime)} / {formatTime(duration)}
                        </span>
                      </div>
                      {/* Shown ONLY if the browser blocked autoplay-with-sound. */}
                      {muted && (
                        <button
                          type="button"
                          onClick={unmute}
                          aria-label={t("unmuteAria")}
                          className="pointer-events-auto inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[var(--color-accent)] text-[var(--color-bg)] font-body uppercase text-[9px] font-medium hover:opacity-90 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-bg)]"
                          style={{ letterSpacing: "0.1em" }}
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
                className="flex min-h-0 flex-1 flex-col md:w-[380px] lg:w-[420px] md:h-[min(84vh,720px)] md:border-l border-[var(--color-border)]"
                aria-label={t("questionsAria")}
              >
                {/* Header */}
                <div className="shrink-0 px-5 md:px-7 pt-4 md:pt-7 pb-3 md:pb-5 border-b border-[var(--color-border)]">
                  <div className="flex items-center justify-between gap-4">
                    <span
                      className="font-body uppercase text-[10px] md:text-[11px] leading-none text-[var(--color-text-muted)]"
                      style={{ letterSpacing: "0.18em" }}
                    >
                      {t("interviewLabel")}
                    </span>
                    <span className="font-mono text-[10px] md:text-[11px] leading-none text-[var(--color-text-muted)] tabular-nums">
                      {t("questionsCount", { count: chapters.length })}
                    </span>
                  </div>
                  <p className="mt-2.5 md:mt-4 font-display text-[22px] md:text-[30px] leading-[1.05] text-[var(--color-text)]">
                    {video.name}
                  </p>
                  <p className="mt-1 font-body text-[12px] md:text-[13px] text-[var(--color-text-muted)] truncate">
                    {video.role} · {video.company}
                  </p>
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
                      <li key={`${c.topic}-${c.time}`} className="relative border-b border-[var(--color-border)] last:border-b-0">
                        <button
                          type="button"
                          onClick={() => playFrom(c.time)}
                          aria-current={active ? "step" : undefined}
                          aria-label={t("jumpToAria", { question })}
                          className={`group relative grid w-full grid-cols-[28px_1fr_auto] items-start gap-x-3 px-5 md:px-7 py-3.5 md:py-[18px] text-left transition-colors duration-200 focus-visible:outline-none focus-visible:bg-[var(--color-surface-2)] ${
                            active ? "bg-[var(--color-surface-2)]" : "hover:bg-[var(--color-surface-2)]/70"
                          }`}
                        >
                          {/* Red rail on the active question — slides between rows. */}
                          {active && (
                            <motion.span
                              layoutId="testimonial-active-rail"
                              className="absolute left-0 top-0 bottom-0 w-[3px] bg-[var(--color-accent)]"
                              transition={{ type: "spring", stiffness: 420, damping: 38 }}
                            />
                          )}

                          <span
                            className={`pt-[3px] font-mono text-[11px] leading-none tabular-nums transition-colors ${
                              active ? "text-[var(--color-accent)]" : "text-[var(--color-text-muted)]"
                            }`}
                          >
                            {pad2(i + 1)}
                          </span>

                          <span className="flex min-w-0 flex-col gap-1.5">
                            <span
                              className={`font-body uppercase text-[9.5px] leading-none transition-colors ${
                                active ? "text-[var(--color-accent)]" : "text-[var(--color-text-muted)]"
                              }`}
                              style={{ letterSpacing: "0.16em" }}
                            >
                              {t(`chapters.${c.topic}.topic`)}
                            </span>
                            <span
                              className={`font-display text-[18px] md:text-[21px] leading-[1.18] transition-colors ${
                                active
                                  ? "text-[var(--color-text)]"
                                  : past
                                    ? "text-[var(--color-text-muted)]"
                                    : "text-[var(--color-text)]/85 group-hover:text-[var(--color-text)]"
                              } ${active ? "italic" : ""}`}
                            >
                              {question}
                            </span>
                          </span>

                          <span className="flex h-[14px] items-center pt-[1px]">
                            {active ? (
                              <PlayingBars playing={isPlaying} />
                            ) : (
                              <span className="font-mono text-[10.5px] leading-none text-[var(--color-text-muted)] tabular-nums">
                                {formatTime(c.time)}
                              </span>
                            )}
                          </span>

                          {/* Progress of the answer being played */}
                          {active && (
                            <span
                              className="absolute bottom-0 left-0 right-0 h-[2px] bg-[var(--color-border)]"
                              aria-hidden="true"
                            >
                              <span
                                className="absolute inset-y-0 left-0 bg-[var(--color-accent)]"
                                style={{ width: `${chapterProgress(i) * 100}%` }}
                              />
                            </span>
                          )}
                        </button>
                      </li>
                    );
                  })}
                </ol>

                {/* Hint */}
                <p className="hidden md:block shrink-0 px-7 py-4 border-t border-[var(--color-border)] font-body text-[12px] text-[var(--color-text-muted)]">
                  <span className="text-[var(--color-accent)]">→ </span>
                  {t("questionsHint")}
                </p>
              </aside>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );

  return createPortal(node, document.body);
}
