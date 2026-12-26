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

export type TestimonialId = "javier" | "themis" | "jorge" | "daniel";

/**
 * Interview topics. Each one has a short label and the question that was
 * asked, translated in messages/{es,en}.json → videoTestimonial.chapters.<topic>.
 */
export type ChapterTopic =
  | "response"
  | "gym"
  | "firstContact"
  | "intro"
  | "problem"
  | "experience"
  | "results"
  | "trust"
  | "closeness"
  | "recommendation";

/** A question in the interview: the answer starts at `time` (seconds). */
export type VideoChapter = { time: number; topic: ChapterTopic };

export type TestimonialMedia = {
  cards?: "noal" | "social" | "fada" | "gotten";
  video: string;
  englishSubtitles?: string;
  /** English edit. Divide Spanish chapter times by this factor. */
  english?: { src: string; speed: number };
  poster: string;
  /** Poster for the outside cards when the full frame doesn't crop well there. */
  cardPoster?: string;
  /** Optional interview questions, shown as a clickable index in the player. */
  chapters?: VideoChapter[];
};

const VIDEO_BASE = (process.env.NEXT_PUBLIC_VIDEO_BASE_URL ?? "").replace(/\/$/, "");

/** Chapter timestamps (seconds) per video — real moments from each interview. */
export const TESTIMONIAL_MEDIA: Record<TestimonialId, TestimonialMedia> = {
  daniel: {
    cards: "gotten",
    video: "/testimonials/daniel-gotten-gym.mp4?v=2",
    englishSubtitles: "/testimonials/en/daniel-gotten-gym.vtt?v=2",
    poster: "/miniaturas-videotestimonios/daniel-gotten-gym.jpg?v=2",
    cardPoster: "/miniaturas-videotestimonios/daniel-gotten-gym-tarjeta.jpg?v=2",
    chapters: [
      { time: 0, topic: "response" },
      { time: 5.2, topic: "gym" },
      { time: 12.32, topic: "firstContact" },
      { time: 22.8, topic: "experience" },
      { time: 35, topic: "recommendation" },
    ],
  },
  javier: {
    cards: "social",
    video: `${VIDEO_BASE}/testimonials/javier-flores.mp4`,
    english: { src: "/testimonials/en/javier-flores.mp4?v=2", speed: 1.18 },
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
    cards: "fada",
    video: `${VIDEO_BASE}/testimonials/themis-lopez.mp4`,
    english: { src: "/testimonials/en/themis-lopez.mp4?v=2", speed: 1.22 },
    poster: "/miniaturas-videotestimonios/themis.jpg",
    chapters: [
      { time: 0, topic: "intro" },
      { time: 5, topic: "problem" },
      { time: 35, topic: "experience" },
      { time: 77, topic: "results" },
      { time: 97, topic: "recommendation" },
    ],
  },
  jorge: {
    cards: "noal",
    video: `${VIDEO_BASE}/testimonials/jorge-duarte.mp4`,
    english: { src: "/testimonials/en/jorge-duarte.mp4?v=2", speed: 1.22 },
    poster: "/miniaturas-videotestimonios/jorge-duarte.jpg",
    // The face sits low in this frame: the card uses a crop from "MAKING" down.
    cardPoster: "/miniaturas-videotestimonios/jorge-duarte-tarjeta.jpg",
    chapters: [
      { time: 0, topic: "intro" },
      { time: 13, topic: "experience" },
      { time: 24.5, topic: "closeness" },
      { time: 48.5, topic: "recommendation" },
    ],
  },
};
