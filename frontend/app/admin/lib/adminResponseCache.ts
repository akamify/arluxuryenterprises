// Short-lived, memory-only snapshots for this browser tab. Never persisted.
const entries = new Map<string, { value: unknown; expiresAt: number }>();
const lifetime = 60_000;
let generation = 0;
export function adminCacheKey(path: string) {
  const url = new URL(path, "http://admin.local");
  url.searchParams.sort();
  return url.pathname + url.search;
}
export function canCacheAdminResponse(path: string) {
  const pathname = new URL(path, "http://admin.local").pathname;
  // Authentication and editable form records must always start from fresh data.
  return !pathname.startsWith("/auth/") && pathname !== "/settings" &&
    !(/^\/products\/[^/]+$/.test(pathname) && !["/products/limits", "/products/drafts"].includes(pathname)) && !/^\/products\/drafts\/[^/]+$/.test(pathname) && pathname !== "/users" &&
    !["/settings/product-detail-content", "/size-guide"].includes(pathname);
}
export const adminResponseCache = {
  get generation() { return generation; },
  peek<T>(path: string): T | undefined {
    if (!canCacheAdminResponse(path)) return undefined;
    const key = adminCacheKey(path), entry = entries.get(key);
    if (!entry) return undefined;
    if (entry.expiresAt <= Date.now()) { entries.delete(key); return undefined; }
    return structuredClone(entry.value) as T;
  },
  put(path: string, value: unknown, requestGeneration: number) {
    if (requestGeneration !== generation || !canCacheAdminResponse(path)) return;
    const key = adminCacheKey(path);
    entries.delete(key);
    if (entries.size >= 80) entries.delete(entries.keys().next().value!);
    entries.set(key, { value: structuredClone(value), expiresAt: Date.now() + lifetime });
  },
  clear() { generation++; entries.clear(); },
};
