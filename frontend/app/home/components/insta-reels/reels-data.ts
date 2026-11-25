import { defaultPublicSettings, fetchPublicSettings } from "../../../utils/public-settings";
import { cachedFetch, getCachedJson } from "../../../utils/cachedFetch";
import type { RawReel, Reel } from "./reels-types";

export const REELS_ENDPOINT = "/api/site-settings";
export const MOCK_REELS: Reel[] = [];
const RETRY_DELAYS_MS = [0, 700, 1800, 3500];

function getString(value: unknown, fallback = "") {
  return typeof value === "string" ? value.trim() : fallback;
}

function formatDate(value?: string) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function trimText(text: string, max = 80) {
  return text.length > max ? `${text.slice(0, max).trim()}...` : text;
}

export function normalizeReel(raw: RawReel, index: number): Reel | null {
  const videoUrl =
    getString(raw.videoUrl) ||
    getString(raw.video_url) ||
    getString(raw.mediaUrl) ||
    getString(raw.media_url);

  if (!videoUrl) return null;

  const title =
    getString(raw.title) ||
    getString(raw.name) ||
    getString(raw.caption).split("\n")[0]?.trim() ||
    `Video Testimonial ${index + 1}`;

  return {
    id: String(raw.id || raw._id || raw.reel_id || raw.instagramMediaId || `reel-${index}`),
    title,
    description:
      getString(raw.description) ||
      getString(raw.caption) ||
      getString(raw.text) ||
      "Watch this customer wellness story.",
    videoUrl,
    thumbnailUrl:
      getString(raw.thumbnailUrl) ||
      getString(raw.thumbnail_url) ||
      getString(raw.coverUrl) ||
      getString(raw.cover_url),
    permalink: getString(raw.permalink),
    username: getString(raw.username),
    designation: getString(raw.designation),
    date: getString(raw.date) || formatDate(raw.timestamp || raw.createdAt) || "",
  };
}

export function extractReels(payload: unknown): RawReel[] {
  if (Array.isArray(payload)) return payload as RawReel[];
  if (!payload || typeof payload !== "object") return [];
  const cacheEntry = payload as { data?: unknown; status?: number };
  if (cacheEntry.status !== undefined && cacheEntry.data) return extractReels(cacheEntry.data);

  const data = payload as {
    reels?: RawReel[];
    videoTestimonials?: RawReel[];
    data?: RawReel[] | { reels?: RawReel[]; videoTestimonials?: RawReel[] };
  };
  if (Array.isArray(data.reels)) return data.reels;
  if (Array.isArray(data.videoTestimonials)) return data.videoTestimonials;
  if (data.data && !Array.isArray(data.data) && Array.isArray(data.data.reels)) return data.data.reels;
  if (data.data && !Array.isArray(data.data) && Array.isArray(data.data.videoTestimonials)) return data.data.videoTestimonials;
  if (Array.isArray(data.data)) return data.data;
  return [];
}

export function extractHandle(payload: unknown) {
  if (!payload || typeof payload !== "object") return "";
  const cacheEntry = payload as { data?: unknown; status?: number };
  if (cacheEntry.status !== undefined && cacheEntry.data) return extractHandle(cacheEntry.data);

  const data = payload as {
    handle?: string;
    instagramReels?: { handle?: string };
    data?: { handle?: string; instagramReels?: { handle?: string } };
  };
  return (
    getString(data.handle) ||
    getString(data.instagramReels?.handle) ||
    getString(data.data?.handle) ||
    getString(data.data?.instagramReels?.handle)
  );
}

export function extractEnabled(payload: unknown) {
  if (!payload || typeof payload !== "object") return true;
  const cacheEntry = payload as { data?: unknown; status?: number };
  if (cacheEntry.status !== undefined && cacheEntry.data) return extractEnabled(cacheEntry.data);

  const data = payload as {
    enabled?: boolean;
    instagramReels?: { enabled?: boolean };
    data?: { enabled?: boolean; instagramReels?: { enabled?: boolean } };
  };
  if (typeof data.enabled === "boolean") return data.enabled;
  if (typeof data.instagramReels?.enabled === "boolean") return data.instagramReels.enabled;
  if (typeof data.data?.enabled === "boolean") return data.data.enabled;
  if (typeof data.data?.instagramReels?.enabled === "boolean") return data.data.instagramReels.enabled;
  return true;
}

export async function loadReelSources() {
  const fallbackHandle =
    defaultPublicSettings.instagramReels?.handle ||
    defaultPublicSettings.storeName ||
    "Video testimonials";
  const [settingsResult, reelsResult] = await Promise.allSettled([
    fetchPublicSettings(),
    cachedFetch(REELS_ENDPOINT, undefined, 600000, true),
  ]);

  const publicSettings =
    settingsResult.status === "fulfilled" ? settingsResult.value : defaultPublicSettings;
  const settingsHandle = publicSettings.instagramReels?.handle || publicSettings.storeName || fallbackHandle;
  const settingsReels = extractReels({ videoTestimonials: publicSettings.videoTestimonials || [] })
    .map(normalizeReel)
    .filter((reel): reel is Reel => Boolean(reel));

  if (reelsResult.status !== "fulfilled" || !reelsResult.value.ok) {
    return {
      enabled: publicSettings.instagramReels?.enabled !== false,
      handle: settingsHandle,
      reels: settingsReels,
      shouldRetry: settingsReels.length === 0,
    };
  }

  const data = await reelsResult.value.json();
  const freshReels = extractReels(data)
    .map(normalizeReel)
    .filter((reel): reel is Reel => Boolean(reel));
  const reels = freshReels.length ? freshReels : settingsReels;

  return {
    enabled: extractEnabled(data) || reels.length > 0,
    handle: extractHandle(data) || settingsHandle,
    reels,
    shouldRetry: reels.length === 0 && extractEnabled(data),
  };
}

export function seedCachedReels() {
  const cached = getCachedJson(REELS_ENDPOINT);
  const reels = extractReels(cached)
    .map(normalizeReel)
    .filter((reel): reel is Reel => Boolean(reel));

  return {
    enabled: cached ? extractEnabled(cached) : true,
    handle: extractHandle(cached),
    reels,
  };
}

export function getRetryDelay(attempt: number) {
  return RETRY_DELAYS_MS[attempt + 1];
}

export function canRetry(attempt: number) {
  return attempt < RETRY_DELAYS_MS.length - 1;
}
