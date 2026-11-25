"use client";

/* eslint-disable @typescript-eslint/no-explicit-any */
type CacheEntry = {
  ts: number;
  data: any;
  status: number;
};

const DEFAULT_TIMEOUT_MS = 5500;
const DEFAULT_RETRIES = 0;
const RETRY_DELAYS_MS = [450, 1200];
const inFlightRequests = new Map<string, Promise<Response>>();
const memoryCache = new Map<string, CacheEntry>();

export const isReloadNavigation = () => {
  if (typeof window === "undefined") return false;

  const navigation = window.performance?.getEntriesByType("navigation")[0] as
    | PerformanceNavigationTiming
    | undefined;

  return navigation?.type === "reload";
};

const isRetryableStatus = (status: number) =>
  status === 408 || status === 429 || status === 500 || status === 502 || status === 503 || status === 504;

const delay = (ms: number) => new Promise((resolve) => window.setTimeout(resolve, ms));

async function fetchWithTimeout(url: string, options?: RequestInit) {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), DEFAULT_TIMEOUT_MS);

  try {
    return await fetch(url, {
      ...options,
      cache: options?.cache || "no-store",
      signal: options?.signal || controller.signal,
    });
  } finally {
    window.clearTimeout(timeout);
  }
}

export const getCachedJson = (
  url: string,
  _options?: RequestInit,
  ttlMs = 600000,
  allowStale = true,
): CacheEntry | null => {
  const hit = memoryCache.get(`GET:${url}`);
  if (!hit) return null;
  if (allowStale || Date.now() - hit.ts <= ttlMs) return hit;
  memoryCache.delete(`GET:${url}`);
  return null;
};

export async function cachedFetch(
  url: string,
  options?: RequestInit,
  _ttlMs?: number,
  _allowStale?: boolean,
): Promise<Response> {
  const requestKey =
    !options || !options.method || options.method === "GET"
      ? `GET:${url}`
      : "";
  if (requestKey && inFlightRequests.has(requestKey)) {
    return (await inFlightRequests.get(requestKey)!).clone();
  }

  const cached = requestKey ? getCachedJson(url, options, _ttlMs, false) : null;
  if (cached && cached.status >= 200 && cached.status < 300) {
    return Response.json(cached.data, { status: cached.status });
  }

  const request = fetchWithRetry(url, options).then(async (response) => {
    if (requestKey && response.ok) {
      const clone = response.clone();
      clone
        .json()
        .then((data) => {
          memoryCache.set(requestKey, { ts: Date.now(), data, status: response.status });
        })
        .catch(() => undefined);
    }
    return response;
  });
  if (requestKey) {
    inFlightRequests.set(requestKey, request);
    void request.finally(() => inFlightRequests.delete(requestKey)).catch(() => undefined);
  }

  return (await request).clone();
}

async function fetchWithRetry(url: string, options?: RequestInit): Promise<Response> {
  let lastError: unknown;

  for (let attempt = 0; attempt <= DEFAULT_RETRIES; attempt += 1) {
    try {
      const response = await fetchWithTimeout(url, options);
      if (!isRetryableStatus(response.status) || attempt === DEFAULT_RETRIES) {
        return response;
      }
    } catch (error) {
      lastError = error;
      if (attempt === DEFAULT_RETRIES) throw error;
    }

    await delay(RETRY_DELAYS_MS[attempt] || 0);
  }

  throw lastError instanceof Error ? lastError : new Error("Request failed");
}
