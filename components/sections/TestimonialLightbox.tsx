"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, ArrowRight, Pause, Play, Volume2, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { useLocale, useTranslations } from "next-intl";
import { AsteriskIcon } from "@/components/ui/AsteriskIcon";
import { TESTIMONIAL_MEDIA, type VideoChapter } from "@/lib/testimonial-media";
import { TestimonialCards } from "./TestimonialCards";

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
  const locale = useLocale();
  const [original, setOriginal] = useState(false);
  const [dubFailed, setDubFailed] = useState(false);
  const resume = useRef<{ time: number; playing: boolean } | null>(null);
  const [portalTarget, setPortalTarget] = useState<HTMLElement | null>(null);
  const [muted, setMuted] = useState(false); // sound ON by default
  const [videoErrored, setVideoErrored] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  // Mobile: the controls and the name fade out after a while of playing.
  const [controlsVisible, setControlsVisible] = useState(true);
  const hideTimer = useRef<number | undefined>(undefined);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const cardRef = useRef<HTMLDivElement | null>(null);
  const listRef = useRef<HTMLOListElement | null>(null);
  const stripRef = useRef<HTMLDivElement | null>(null);
  // Swipe on the mobile strip: our own smooth scrolls are told apart from the
  // finger's, and the finger's jump to the question it stops on.
  const stripAutoScroll = useRef(false);
  const stripTouching = useRef(false);
  const stripSettle = useRef<number | undefined>(undefined);
  const closeRef = useRef<HTMLButtonElement | null>(null);

  // The video on screen. It outlives `videoProp` for the fade-out on close and
  // is then removed on a timer — not by framer-motion's exit animation, which
  // sometimes never finished and left an invisible layer eating every click.
  const [video, setVideo] = useState<LightboxVideo | null>(null);
  const open = Boolean(videoProp);
  const closing = Boolean(video) && !open;
  useEffect(() => {
    if (videoProp) {
      setOriginal(false);
      setDubFailed(false);
      resume.current = null;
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
  const media = Object.values(TESTIMONIAL_MEDIA).find((item) => item.video === video?.videoSrc);
  const cards = showVideo ? media?.cards : undefined;
  const english = locale === "en" ? media?.english : undefined;
  const dubbed = !!english && !original && !dubFailed;
  const speed = dubbed ? english.speed : 1;
  const chapters = (video?.chapters ?? []).map((chapter) => ({
    ...chapter, time: chapter.time / speed,
  }));
  const hasChapters = showVideo && chapters.length > 0;

  function switchAudio() {
    const player = videoRef.current;
    if (!player) return;
    // Keep the pending position in the original Spanish timeline.
    resume.current = { time: player.currentTime * speed, playing: !player.paused };
    setOriginal(!original);
  }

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
      } catch (error) {
        if (cancelled || !(error instanceof DOMException) || error.name !== "NotAllowedError") return;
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

  /** Show the controls again and restart the countdown that hides them. */
  const wake = useCallback(() => {
    setControlsVisible(true);
    window.clearTimeout(hideTimer.current);
    hideTimer.current = window.setTimeout(() => setControlsVisible(false), 2500);
  }, []);

  useEffect(() => {
    if (!open || !isPlaying) {
      window.clearTimeout(hideTimer.current);
      setControlsVisible(true);
      return;
    }
    wake();
    return () => window.clearTimeout(hideTimer.current);
  }, [open, isPlaying, wake]);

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

  // Mobile: slide the question strip so the one playing sits in the centre.
  useEffect(() => {
    const strip = stripRef.current;
    if (!strip || activeIdx < 0) return;
    const card = strip.children[activeIdx] as HTMLElement | undefined;
    if (!card) return;
    if (stripTouching.current) return; // never pull the strip from under a finger
    const left = Math.max(0, card.offsetLeft - (strip.clientWidth - card.offsetWidth) / 2);
    if (Math.abs(strip.scrollLeft - left) < 2) return;
    stripAutoScroll.current = true;
    strip.scrollTo({ left, behavior: "smooth" });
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

  // Mobile only (the classes that use it are max-md:): controls faded out.
  const hideUi = hasChapters && isPlaying && !controlsVisible;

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
              ? "relative min-h-0 flex-1 bg-[#1D1D1B] w-full md:flex-none md:shrink-0 md:w-auto md:h-[min(84vh,720px)] md:aspect-[9/16]"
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
              src={dubbed ? english.src : video.videoSrc}
              lang={dubbed ? "en" : "es"}
              poster={video.posterSrc}
              autoPlay={open && (resume.current?.playing ?? isPlaying)}
              muted={muted}
              playsInline
              loop
              onError={() => {
                if (dubbed) {
                  resume.current ??= { time: currentTime * speed, playing: isPlaying };
                  setDubFailed(true);
                } else setVideoErrored(true);
              }}
              onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
              onLoadedMetadata={(e) => {
                const player = e.currentTarget;
                setDuration(player.duration);
                const pending = resume.current;
                resume.current = null;
                if (!pending || !open) return;
                player.currentTime = Math.min(pending.time / speed, player.duration);
                if (!pending.playing) {
                  player.pause();
                  return;
                }
                player.play().catch((error) => {
                  if (error.name === "NotAllowedError") {
                    player.muted = true;
                    setMuted(true);
                    player.play().catch(() => setIsPlaying(false));
                  } else if (error.name !== "AbortError") setIsPlaying(false);
                });
              }}
              onPlay={() => setIsPlaying(true)}
              onPause={() => setIsPlaying(false)}
              className={`absolute inset-0 w-full h-full object-cover ${
                hasChapters ? "max-md:object-contain" : ""
              }`}
            >
              {locale === "en" && !dubbed && media?.englishSubtitles && (
                <track kind="subtitles" srcLang="en" label="English" src={media.englishSubtitles} default />
              )}
            </video>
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
              onClick={() => {
                // While the controls are hidden on mobile, a tap only brings them back.
                const hidden = !controlsVisible && window.matchMedia("(max-width: 767px)").matches;
                if (!hidden) togglePlay();
                wake();
              }}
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
          {/* Mobile: the shade only covers the last 170 px, so the frame stays clean. */}
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-x-0 bottom-0 z-[15] h-[170px] bg-gradient-to-t from-black/65 to-transparent transition-opacity duration-[180ms] md:hidden ${
              hideUi ? "opacity-0" : ""
            }`}
          />
          <div
            className={`absolute inset-x-0 bottom-0 z-20 flex flex-col gap-3 px-4 pb-4 pointer-events-none transition-opacity duration-[180ms] md:bg-gradient-to-t md:from-black/85 md:via-black/30 md:to-transparent md:px-5 md:pt-16 ${
              hideUi ? "max-md:opacity-0" : ""
            }`}
          >
            {/* Name + role. With questions, on desktop it lives in the side panel. */}
            <div className={`flex flex-col gap-1 text-white ${hasChapters ? "md:hidden" : ""}`}>
              <span className="text-[16px] leading-[20px] font-medium truncate">{video.name}</span>
              <span className="text-[12px] leading-[16px] text-white/85 truncate">
                {video.role} · {video.company}
              </span>
            </div>

            {showVideo && english && (
              <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[12px] leading-4 text-white">
                <span aria-live="polite">{t(dubbed ? "dubNotice" : "originalNotice")}</span>
                {!dubFailed && (
                  <button
                    type="button"
                    className={`-my-1 py-1 underline underline-offset-4 hover:text-white/80 pointer-events-auto ${hideUi ? "max-md:pointer-events-none" : ""}`}
                    onClick={switchAudio}
                  >
                    {t(dubbed ? "hearOriginal" : "hearDub")}
                  </button>
                )}
              </div>
            )}
            {showVideo && (
              <>
                {/* Timeline — one segment per question when there are chapters. */}
                <div
                  onClick={onBarClick}
                  className={`relative -my-[14px] h-11 flex items-center cursor-pointer group/bar pointer-events-auto md:my-0 md:h-4 ${
                    hideUi ? "max-md:pointer-events-none" : ""
                  }`}
                  aria-hidden="true"
                >
                  {hasChapters && duration > 0 ? (
                    <div className="absolute inset-x-0 flex h-[3px] gap-[3px] transition-[height] duration-200 group-hover/bar:h-[5px]">
                      {chapters.map((c, i) => {
                        const width = ((chapterEnd(i) - c.time) / duration) * 100;
                        return (
                          <span
                            key={i}
                            className="relative h-full overflow-hidden bg-white/30 md:bg-white/25"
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
                    className="absolute h-2.5 w-2.5 -translate-x-1/2 rounded-full bg-white shadow-[0_2px_6px_rgba(0,0,0,0.4)] transition-transform group-hover/bar:scale-110 md:h-3 md:w-3"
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
                      className={`pointer-events-auto -ml-1 flex h-7 w-7 items-center justify-center text-white ${
                        hideUi ? "max-md:pointer-events-none" : ""
                      } transition-colors hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lb-accent)]`}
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
              className={`relative min-h-0 overflow-y-auto overscroll-contain ${cards ? "flex-initial" : "flex-1"}`}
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
                      className={`group relative grid w-full grid-cols-[26px_1fr_auto] items-start gap-x-3 px-5 py-4 text-left transition-colors duration-200 ease-[var(--lb-ease)] focus-visible:bg-[var(--lb-hover)] focus-visible:outline-none md:px-7 ${cards && chapters.length > 4 ? "md:py-3 md:[@media(max-height:750px)]:py-2" : "md:py-5"} ${
                        active ? "bg-[var(--lb-hover)]" : "hover:bg-[var(--lb-hover)]"
                      }`}
                    >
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

            {cards ? (
              <TestimonialCards key={cards} kind={cards} />
            ) : (
              <p className="hidden shrink-0 items-center gap-2 border-t border-[var(--lb-line)] px-7 py-4 text-[13px] text-[var(--lb-muted)] md:flex">
                <span className="text-[var(--lb-accent)]">→</span>
                {t("questionsHint")}
              </p>
            )}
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
            onPointerDown={wake}
          >
            {/* Counter + arrows: one quiet 44 px row. */}
            <div className="flex h-11 items-center justify-between gap-3 pl-4 pr-2">
              <span className="font-mono text-[10px] uppercase leading-none tracking-[0.14em] text-[var(--lb-muted)] tabular-nums">
                {t.rich("questionOf", {
                  current: pad2(Math.max(activeIdx, 0) + 1),
                  total: pad2(chapters.length),
                  b: (chunks) => <span className="text-[var(--lb-text)]">{chunks}</span>,
                })}
              </span>
              <span className="flex items-center gap-1">
                {[-1, 1].map((dir) => {
                  const target = activeIdx + dir;
                  const disabled = target < 0 || target >= chapters.length;
                  const Icon = dir < 0 ? ArrowLeft : ArrowRight;
                  return (
                    <span key={dir} className="flex items-center gap-1">
                      {dir > 0 && (
                        <span aria-hidden="true" className="h-4 w-px bg-[var(--lb-line)]" />
                      )}
                      <button
                        type="button"
                        disabled={disabled}
                        onClick={() => playFrom(chapters[target].time)}
                        aria-label={dir < 0 ? t("prevQuestionAria") : t("nextQuestionAria")}
                        className="flex h-11 w-11 items-center justify-center text-[var(--lb-text)] transition-opacity disabled:opacity-25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--lb-accent)]"
                      >
                        <Icon size={18} strokeWidth={1.75} />
                      </button>
                    </span>
                  );
                })}
              </span>
            </div>

            {/* The questions: the active one centred, 16 px of each neighbour
                peeking in as a hint that you can swipe. */}
            <div
              ref={stripRef}
              className="relative flex touch-pan-x snap-x snap-mandatory gap-2 overflow-x-auto overscroll-x-contain px-6 pb-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
              data-lenis-prevent
              onTouchStart={() => {
                stripTouching.current = true;
                stripAutoScroll.current = false;
              }}
              onTouchEnd={(e) => {
                stripTouching.current = false;
                // If the finger rested before lifting, the strip is already still:
                // check where it stopped now.
                e.currentTarget.dispatchEvent(new Event("scroll"));
              }}
              onWheel={() => {
                stripAutoScroll.current = false;
              }}
              onScroll={(e) => {
                const strip = e.currentTarget;
                window.clearTimeout(stripSettle.current);
                // When the strip comes to rest, play the question in the centre.
                stripSettle.current = window.setTimeout(() => {
                  if (stripAutoScroll.current) {
                    stripAutoScroll.current = false;
                    return;
                  }
                  if (stripTouching.current) return;
                  const centre = strip.scrollLeft + strip.clientWidth / 2;
                  let nearest = 0;
                  let best = Infinity;
                  Array.from(strip.children).forEach((el, i) => {
                    const c = el as HTMLElement;
                    const d = Math.abs(c.offsetLeft + c.offsetWidth / 2 - centre);
                    if (d < best) {
                      best = d;
                      nearest = i;
                    }
                  });
                  if (nearest !== activeIdx && chapters[nearest]) {
                    playFrom(chapters[nearest].time);
                    wake();
                  }
                }, 140);
              }}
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
                    className={`relative flex w-[calc(100vw-48px)] shrink-0 snap-center snap-always flex-col gap-1.5 border border-[var(--lb-line)] p-3 text-left transition-colors duration-[220ms] ease-[var(--lb-ease)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--lb-accent)] ${
                      active ? "bg-[var(--lb-hover)]" : "bg-[var(--lb-bg)]"
                    }`}
                  >
                    {/* 2 px of red on the left: the only accent of the active card. */}
                    <span
                      aria-hidden="true"
                      className={`absolute -left-px bottom-[-1px] top-[-1px] w-[2px] bg-[var(--lb-accent)] transition-opacity duration-[220ms] ${
                        active ? "opacity-100" : "opacity-0"
                      }`}
                    />
                    <span className="flex items-center justify-between gap-2">
                      <span
                        className={`font-mono text-[10px] uppercase leading-[14px] tracking-[0.1em] ${
                          active ? "text-[var(--lb-accent)]" : "text-[var(--lb-muted)]"
                        }`}
                      >
                        {pad2(i + 1)} · {t(`chapters.${c.topic}.topic`)}
                      </span>
                      {active ? (
                        <PlayingBars playing={isPlaying} />
                      ) : (
                        <span className="font-mono text-[10px] leading-[14px] text-[var(--lb-muted)] tabular-nums">
                          {formatTime(c.time)}
                        </span>
                      )}
                    </span>
                    {/* Room for two lines on every card, so the strip never jumps. */}
                    <span
                      className={`min-h-[46px] text-[18px] font-medium leading-[23px] tracking-[-0.01em] transition-colors duration-[220ms] [@media(max-height:700px)]:min-h-[42px] [@media(max-height:700px)]:text-[17px] [@media(max-height:700px)]:leading-[21px] ${
                        active ? "text-[var(--lb-text)]" : "text-[var(--lb-muted)]"
                      }`}
                    >
                      {question}
                    </span>
                  </button>
                );
              })}
            </div>
            {cards && <TestimonialCards key={cards} kind={cards} />}
          </nav>
        )}
      </motion.div>
    </motion.div>
  );

  return node ? createPortal(node, portalTarget) : null;
}
