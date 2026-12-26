/**
 * Client-side tracking utilities for stitching web visits, forms and meetings
 * to the CRM under a single visitor identity.
 *
 * Contract reference: `public/web-integration.md`.
 *
 * Keys used:
 *   - localStorage `bp_visitor_id`         — UUID v4, persistent across sessions
 *   - localStorage `bp_session_id`         — UUID v4, rotates after 30min idle
 *   - localStorage `bp_session_last_seen`  — epoch ms of last activity
 *   - localStorage `bp_first_touch`        — { utm_*, gclid, fbclid, msclkid, referrer, landing_url }
 *
 * All functions are SSR-safe — they no-op (returning sensible defaults) when
 * `window` is undefined.
 */

const VISITOR_KEY = "bp_visitor_id";
const SESSION_KEY = "bp_session_id";
const SESSION_LAST_SEEN_KEY = "bp_session_last_seen";
const ENTRY_KEY = "bp_session_entry";
const FIRST_TOUCH_KEY = "bp_first_touch";

/** Session rotates after 30 min of inactivity. */
const SESSION_IDLE_MS = 30 * 60 * 1000;

const UTM_KEYS = [
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_term",
  "utm_content",
] as const;
const CLICK_ID_KEYS = ["gclid", "fbclid", "msclkid", "ttclid"] as const;

export type UtmParams = Partial<Record<(typeof UTM_KEYS)[number], string>>;
export type ClickIds = Partial<Record<(typeof CLICK_ID_KEYS)[number], string>>;

export type FirstTouch = UtmParams &
  ClickIds & {
    referrer?: string;
    landing_url?: string;
    captured_at?: string;
  };

export type TrackingContext = {
  visitor_id: string;
  session_id: string;
  utm: UtmParams;
  click_ids: ClickIds;
  first_touch: FirstTouch | null;
  landing_url?: string;
  page_url: string;
  page_title: string;
  referrer: string;
  user_agent: string;
  viewport_width: number;
  viewport_height: number;
};

// When storage is unavailable, keep IDs stable only for this document.
const volatile = new Map<string, string>();

function safeRead(key: string): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(key) ?? volatile.get(key) ?? null;
  } catch {
    return volatile.get(key) ?? null;
  }
}

function safeWrite(key: string, value: string) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, value);
  } catch {
    volatile.set(key, value);
  }
}

function safeRemove(key: string) {
  if (typeof window === "undefined") return;
  try {
    volatile.delete(key);
    window.localStorage.removeItem(key);
  } catch {
    /* noop */
  }
}

/** UUID v4 — uses crypto.randomUUID when available, falls back to a polyfill. */
export function uuid(): string {
  if (typeof globalThis.crypto?.randomUUID === "function") {
    return globalThis.crypto.randomUUID();
  }
  // RFC4122 v4 polyfill
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export function getVisitorId(): string {
  if (typeof window === "undefined") return "";
  const existing = safeRead(VISITOR_KEY);
  if (existing) return existing;
  const fresh = uuid();
  safeWrite(VISITOR_KEY, fresh);
  return fresh;
}

export function getSessionId(): string {
  if (typeof window === "undefined") return "";
  const now = Date.now();
  const lastSeenRaw = safeRead(SESSION_LAST_SEEN_KEY);
  const lastSeen = lastSeenRaw ? Number(lastSeenRaw) : 0;
  const existing = safeRead(SESSION_KEY);

  // Expired or missing → mint a new session
  if (!existing || !lastSeen || now - lastSeen > SESSION_IDLE_MS) {
    const fresh = uuid();
    safeWrite(SESSION_KEY, fresh);
    safeWrite(SESSION_LAST_SEEN_KEY, String(now));
    return fresh;
  }

  safeWrite(SESSION_LAST_SEEN_KEY, String(now));
  return existing;
}

function parseQueryParams(): { utm: UtmParams; clicks: ClickIds } {
  if (typeof window === "undefined") return { utm: {}, clicks: {} };
  const params = new URLSearchParams(window.location.search);
  const utm: UtmParams = {};
  for (const key of UTM_KEYS) {
    const value = params.get(key);
    if (value) utm[key] = value;
  }
  const clicks: ClickIds = {};
  for (const key of CLICK_ID_KEYS) {
    const value = params.get(key);
    if (value) clicks[key] = value;
  }
  return { utm, clicks };
}

export function getFirstTouch(): FirstTouch | null {
  const raw = safeRead(FIRST_TOUCH_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as FirstTouch;
  } catch {
    return null;
  }
}

type Entry = {
  session_id: string;
  landing_url?: string;
  referrer?: string;
  utm: UtmParams;
  clicks: ClickIds;
};

let memoryEntry: Entry | undefined;

function readEntry(): Entry | undefined {
  try {
    const raw = window.sessionStorage.getItem(ENTRY_KEY);
    return raw ? JSON.parse(raw) : memoryEntry;
  } catch {
    return memoryEntry;
  }
}

// Keep each tab's entry separate. Never pass private links, query strings
// or fragments to the calendar as landing metadata.
function publicUrl(url: URL) {
  if (/^\/(?:en\/)?(?:propuestas|preview|admin|api|payload-api|descargar|compra|tienda\/gracias)(?:\/|$)/.test(url.pathname)) return undefined;
  return url.origin + url.pathname;
}

function externalOrigin() {
  try {
    const source = new URL(document.referrer);
    if (/^https?:$/.test(source.protocol) && source.origin !== window.location.origin) return source.origin;
  } catch {
    // Direct visit or missing referrer.
  }
}

function sessionEntry(session_id: string): Entry {
  if (typeof window === "undefined") return { session_id, utm: {}, clicks: {} };
  const entry = readEntry();
  const { utm, clicks } = parseQueryParams();
  const tagged = Object.keys(utm).length > 0 || Object.keys(clicks).length > 0;
  // document.referrer stays unchanged across client-side navigations.
  if (entry?.session_id === session_id && !tagged && (memoryEntry || !externalOrigin())) {
    memoryEntry = entry;
    return entry;
  }

  const landing_url = publicUrl(new URL(window.location.href));
  const referrer = externalOrigin();
  const next = { session_id, landing_url, referrer, utm, clicks };
  memoryEntry = next;
  try {
    window.sessionStorage.setItem(ENTRY_KEY, JSON.stringify(next));
  } catch {
    // Storage disabled. Keep the entry in memory for client navigation.
  }
  if (landing_url && !getFirstTouch()) {
    safeWrite(FIRST_TOUCH_KEY, JSON.stringify({
      ...utm, ...clicks, referrer, landing_url, captured_at: new Date().toISOString(),
    }));
  }
  return next;
}

export function captureFirstTouchIfNeeded() {
  sessionEntry(getSessionId());
}

/** Current visit for conversions, original acquisition kept separately. */
export function getTrackingContext(): TrackingContext {
  const visitor_id = getVisitorId();
  const session_id = getSessionId();
  const entry = sessionEntry(session_id);
  return {
    visitor_id,
    session_id,
    utm: entry.utm,
    click_ids: entry.clicks,
    landing_url: entry.landing_url,
    first_touch: getFirstTouch(),
    page_url: typeof window !== "undefined" ? window.location.href : "",
    page_title: typeof document !== "undefined" ? document.title : "",
    referrer: entry.referrer ?? "",
    user_agent: typeof navigator !== "undefined" ? navigator.userAgent : "",
    viewport_width: typeof window !== "undefined" ? window.innerWidth : 0,
    viewport_height: typeof window !== "undefined" ? window.innerHeight : 0,
  };
}

/**
 * Build the `metadata` and query params we hand off to Cal.com so a booking
 * carries the same attribution as a form. Cal.com surfaces these in the
 * `BOOKING_CREATED` webhook payload (metadata + responses).
 */
export function buildCalAttribution(): Record<string, string> {
  const ctx = getTrackingContext();
  const out: Record<string, string> = {
    visitor_id: ctx.visitor_id,
    session_id: ctx.session_id,
  };
  if (ctx.landing_url) out.landing_url = ctx.landing_url;
  if (ctx.referrer) out.referrer = ctx.referrer;
  for (const [k, v] of Object.entries(ctx.utm)) {
    if (v) out[k] = v;
  }
  for (const [k, v] of Object.entries(ctx.click_ids)) {
    if (v) out[k] = v;
  }
  return out;
}

/** Cal flattens metadata keys in the query string of the booking iframe. */
export function calMetadata(attribution: Record<string, string>, nota?: string): Record<string, string> {
  const values = nota ? { ...attribution, interes: nota } : attribution;
  return Object.fromEntries(Object.entries(values).map(([k, v]) => [`metadata[${k}]`, v]));
}

/** Convenience helper for tests / "withdraw consent" flows. */
export function resetTrackingIdentity() {
  memoryEntry = undefined;
  try { window.sessionStorage.removeItem(ENTRY_KEY); } catch { /* unavailable */ }
  safeRemove(VISITOR_KEY);
  safeRemove(SESSION_KEY);
  safeRemove(SESSION_LAST_SEEN_KEY);
  safeRemove(FIRST_TOUCH_KEY);
}
