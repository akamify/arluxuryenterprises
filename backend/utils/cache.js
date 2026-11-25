const store = new Map();
const pending = new Map();

export const getCache = (key) => {
  const hit = store.get(key);
  if (!hit) return null;
  if (hit.expiresAt && hit.expiresAt <= Date.now()) {
    store.delete(key);
    return null;
  }
  return hit.value;
};

export const setCache = (key, value, ttlMs = 0) => {
  const expiresAt = ttlMs > 0 ? Date.now() + ttlMs : 0;
  store.set(key, { value, expiresAt });
  return value;
};

export const getOrSetCache = async (key, loader, ttlMs = 0) => {
  const cached = getCache(key);
  if (cached !== null) return cached;

  if (pending.has(key)) return pending.get(key);

  const request = Promise.resolve()
    .then(loader)
    .then((value) => setCache(key, value, ttlMs))
    .finally(() => pending.delete(key));

  pending.set(key, request);
  return request;
};

export const clearCache = (prefix = "") => {
  for (const key of store.keys()) {
    if (!prefix || key.startsWith(prefix)) store.delete(key);
  }
};

export const clearPublicProductCache = () => {
  [
    "showProducts",
    "productById",
    "productByCategory",
    "topProducts",
    "searchProducts",
    "suggestedProducts",
    "publicBanners",
    "publicSettings",
  ].forEach((prefix) => clearCache(prefix));
};
