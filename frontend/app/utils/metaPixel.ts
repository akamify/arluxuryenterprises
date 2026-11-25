export const META_PIXEL_ID = "2254567512025142";

type MetaPixelContent = {
  id: string;
  quantity?: number;
  item_price?: number;
};

type MetaPixelPayload = Record<
  string,
  string | number | boolean | string[] | MetaPixelContent[] | undefined
>;

declare global {
  interface Window {
    fbq?: (...args: unknown[]) => void;
  }
}

export function trackMetaPixel(event: string, payload?: MetaPixelPayload) {
  if (typeof window === "undefined" || typeof window.fbq !== "function") return;
  const cleanPayload = Object.fromEntries(
    Object.entries(payload || {}).filter(([, value]) => value !== undefined),
  );
  window.fbq("track", event, cleanPayload);
}

const normalizeCurrency = (currency?: string) => currency || "INR";

const normalizeNumber = (value?: number) =>
  typeof value === "number" && Number.isFinite(value) ? value : undefined;

export function trackViewContent(payload: {
  productId?: string | number;
  name?: string;
  value?: number;
  currency?: string;
}) {
  trackMetaPixel("ViewContent", {
    content_ids: payload.productId ? [String(payload.productId)] : undefined,
    content_name: payload.name,
    content_type: "product",
    value: normalizeNumber(payload.value),
    currency: normalizeCurrency(payload.currency),
  });
}

export function trackSearch(query: string) {
  const searchString = query.trim();
  if (!searchString) return;
  trackMetaPixel("Search", { search_string: searchString });
}

export function trackAddToCart(payload: {
  productId?: string | number;
  name?: string;
  value?: number;
  quantity?: number;
  currency?: string;
}) {
  const productId = payload.productId ? String(payload.productId) : undefined;
  const value = normalizeNumber(payload.value);
  const quantity = payload.quantity || 1;
  trackMetaPixel("AddToCart", {
    content_ids: productId ? [productId] : undefined,
    contents: productId ? [{ id: productId, quantity, item_price: value }] : undefined,
    content_name: payload.name,
    content_type: "product",
    value,
    num_items: quantity,
    currency: normalizeCurrency(payload.currency),
  });
}

export function trackInitiateCheckout(payload: {
  value?: number;
  quantity?: number;
  currency?: string;
  items?: Array<{ productId?: string | number; quantity?: number; price?: number }>;
}) {
  const items = (payload.items || [])
    .filter((item) => item.productId)
    .map((item) => ({
      id: String(item.productId),
      quantity: item.quantity || 1,
      item_price: normalizeNumber(item.price),
    }));
  trackMetaPixel("InitiateCheckout", {
    content_ids: items.map((item) => item.id),
    contents: items.length ? items : undefined,
    content_type: "product",
    value: normalizeNumber(payload.value),
    num_items: payload.quantity,
    currency: normalizeCurrency(payload.currency),
  });
}

export function trackPurchase(payload: {
  orderId?: string;
  value?: number;
  currency?: string;
  paymentMethod?: string;
  items?: Array<{ productId?: string | number; quantity?: number; price?: number }>;
}) {
  const items = (payload.items || [])
    .filter((item) => item.productId)
    .map((item) => ({
      id: String(item.productId),
      quantity: item.quantity || 1,
      item_price: normalizeNumber(item.price),
    }));
  trackMetaPixel("Purchase", {
    content_ids: items.map((item) => item.id),
    contents: items.length ? items : undefined,
    content_type: "product",
    order_id: payload.orderId,
    value: normalizeNumber(payload.value),
    currency: normalizeCurrency(payload.currency),
    payment_method: payload.paymentMethod,
  });
}
