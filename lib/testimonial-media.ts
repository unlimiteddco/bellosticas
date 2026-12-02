/**
 * Central media config for the video testimonials — used by the homepage
 * ShortTestimonials grid, the floating widget, and the /love featured videos.
 *
 * VIDEO hosting is env-configurable so the big .mp4 files never need to live
 * in the git repo / Docker image:
 *
 *   NEXT_PUBLIC_VIDEO_BASE_URL unset → /public/testimonials  (local dev)
 *   NEXT_PUBLIC_VIDEO_BASE_URL set   → e.g. https://media.bellostas.studio
 *                                      (Cloudflare R2 public bucket / CDN)
 *
 * Posters are tiny (~100KB) so they always live in /public.
 */

export type TestimonialId = "javier" | "themis";

/**
 * Interview topics. Each one has a short label and the question that was
 * asked, translated in messages/{es,en}.json → videoTestimonial.chapters.<topic>.
 */
export type ChapterTopic =
  | "intro"
  | "problem"
  | "experience"
  | "results"
  | "trust"
  | "recommendation";

/** A question in the interview: the answer starts at `time` (seconds). */
export type VideoChapter = { time: number; topic: ChapterTopic };

export type TestimonialMedia = {
  video: string;
  poster: string;
  /** Optional interview questions, shown as a clickable index in the player. */
  chapters?: VideoChapter[];
};

const VIDEO_BASE = (process.env.NEXT_PUBLIC_VIDEO_BASE_URL ?? "").replace(/\/$/, "");

/** Chapter timestamps (seconds) per video — real moments from each interview. */
export const TESTIMONIAL_MEDIA: Record<TestimonialId, TestimonialMedia> = {
  javier: {
    video: `${VIDEO_BASE}/testimonials/javier-flores.mp4`,
    poster: "/miniaturas-videotestimonios/javier-flores.jpg",
    chapters: [
      { time: 0, topic: "intro" },
      { time: 8, topic: "problem" },
      { time: 28, topic: "experience" },
      { time: 44, topic: "results" },
      { time: 52, topic: "trust" },
      { time: 71, topic: "recommendation" },
    ],
  },
  themis: {
    video: `${VIDEO_BASE}/testimonials/themis-lopez.mp4`,
    poster: "/miniaturas-videotestimonios/themis.jpg",
    chapters: [
      { time: 0, topic: "intro" },
      { time: 5, topic: "problem" },
      { time: 35, topic: "experience" },
      { time: 77, topic: "results" },
      { time: 97, topic: "recommendation" },
    ],
  },
};
