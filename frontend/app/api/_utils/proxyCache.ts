type CachedResponse = {
  body: Uint8Array;
  status: number;
  headers: Array<[string, string]>;
  expiresAt: number;
  staleAt: number;
};

const freshTtlMs = 15 * 1000;
const staleTtlMs = 24 * 60 * 60 * 1000;
const upstreamTimeoutMs = 4500;

const cache = new Map<string, CachedResponse>();
const pending = new Map<string, Promise<CachedResponse>>();

const copyHeaders = (headers: Headers) =>
  Array.from(headers.entries()).filter(([key]) =>
    ["content-type", "content-disposition"].includes(key.toLowerCase()),
  );

const toResponse = (entry: CachedResponse, cacheStatus: "HIT" | "STALE" | "MISS") => {
  const headers = new Headers(entry.headers);
  headers.set("cache-control", "public, s-maxage=15, stale-while-revalidate=86400");
  headers.set("x-proxy-cache", cacheStatus);
  return new Response(entry.body.slice(), { status: entry.status, headers });
};

async function fetchEntry(url: string, init: RequestInit) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), upstreamTimeoutMs);

  try {
    const response = await fetch(url, {
      ...init,
      signal: controller.signal,
      cache: "no-store",
    });
    const body = new Uint8Array(await response.arrayBuffer());
    const now = Date.now();
    return {
      body,
      status: response.status,
      headers: copyHeaders(response.headers),
      expiresAt: now + freshTtlMs,
      staleAt: now + staleTtlMs,
    };
  } finally {
    clearTimeout(timeout);
  }
}

export async function proxyPublicGetWithCache(
  cacheKey: string,
  url: string,
  init: RequestInit,
  onMiss: () => Promise<Response>,
) {
  const now = Date.now();
  const cached = cache.get(cacheKey);

  if (cached && cached.expiresAt > now) {
    return toResponse(cached, "HIT");
  }

  if (cached && cached.staleAt > now) {
    if (!pending.has(cacheKey)) {
      pending.set(
        cacheKey,
        fetchEntry(url, init)
          .then((entry) => {
            if (entry.status < 500) cache.set(cacheKey, entry);
            return entry;
          })
          .finally(() => pending.delete(cacheKey)),
      );
    }
    return toResponse(cached, "STALE");
  }

  if (pending.has(cacheKey)) {
    const entry = await pending.get(cacheKey)!;
    return toResponse(entry, "MISS");
  }

  try {
    const request = fetchEntry(url, init);
    pending.set(cacheKey, request);
    const entry = await request;
    if (entry.status < 500) cache.set(cacheKey, entry);
    return toResponse(entry, "MISS");
  } catch {
    if (cached) return toResponse(cached, "STALE");
    return onMiss();
  } finally {
    pending.delete(cacheKey);
  }
}
