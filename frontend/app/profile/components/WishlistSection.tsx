"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getUserToken, handleAuthExpiredResponse } from "../../utils/auth";
import { buildProductHref } from "../../utils/productUrl";
import { trackAddToCart } from "../../utils/metaPixel";

const API_BASE = "/api/user";
const getToken = () => getUserToken();

type Product = {
  product_id?: number;
  _id?: string;
  name?: string;
  title?: string;
  price?: number;
  mrp?: number;
  selling_price?: number;
  discountedPrice?: number;
  product_image?: string[];
  images?: string[];
  colors?: string[];
  sizes?: string[];
  colorVariants?: {
    color?: string;
    sizes?: { label?: string; size?: string }[] | string[];
    images?: string[];
  }[];
};
type CartLine = { product_id?: string | number };
type VariantSize = string | { label?: string; size?: string };

export default function WishlistSection({ email }: { email: string }) {
  const router = useRouter();
  const [items, setItems] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [cartItems, setCartItems] = useState<CartLine[]>([]);
  const [cartId, setCartId] = useState("");

  const loadWishlist = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/wishlist/list`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-user-token": getToken() },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (handleAuthExpiredResponse(res, data)) return;
      setItems(data?.products || []);
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [email]);

  const pickDefaultVariant = (p: Product) => {
    const firstVariant = p.colorVariants?.[0];
    const color = firstVariant?.color || p.colors?.[0] || "";
    const sizes = Array.isArray(firstVariant?.sizes) ? firstVariant?.sizes : p.sizes || [];
    const size =
      (sizes as VariantSize[])
        .map((s) => (typeof s === "string" ? s : s?.label || s?.size || String(s)))
        .filter((s) => s && s !== "[object Object]")[0] || "";
    return { color, size };
  };

  const addToCart = async (p: Product) => {
    const storedCartId = localStorage.getItem("cart_id") || "";
    const { color, size } = pickDefaultVariant(p);
    const payload = {
      cart_id: storedCartId,
      product_id: p.product_id || p._id,
      color,
      size,
      qty: 1,
      price: p.discountedPrice ?? p.selling_price ?? p.price ?? 0,
      title: p.name || p.title || "Product",
      image: p.images?.[0] || p.product_image?.[0] || "",
    };
    const res = await fetch(`${API_BASE}/add-to-cart`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-user-token": getToken() },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (handleAuthExpiredResponse(res, data)) return;
    if (data?.cart_id) localStorage.setItem("cart_id", data.cart_id);
    if (data?.cart_id) setCartId(data.cart_id);
    trackAddToCart({
      productId: payload.product_id,
      name: payload.title,
      value: Number(payload.price || 0),
      quantity: 1,
      currency: "INR",
    });
    setCartItems(data?.items || []);
    window.dispatchEvent(new Event("cart:updated"));
  };

  const loadCart = async (id: string) => {
    if (!id) {
      setCartItems([]);
      return;
    }
    try {
      const res = await fetch(`${API_BASE}/get-user-cart`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-user-token": getToken() },
        body: JSON.stringify({ cart_id: id }),
      });
      const data = await res.json();
      if (handleAuthExpiredResponse(res, data)) return;
      setCartItems(data?.items || []);
    } catch {
      setCartItems([]);
    }
  };

  const removeWishlist = async (productId?: number | string) => {
    if (!productId) return;
    await fetch(`${API_BASE}/wishlist/remove`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-user-token": getToken() },
      body: JSON.stringify({ email, product_id: productId }),
    }).then(async (res) => {
      const data = await res.json().catch(() => ({}));
      if (handleAuthExpiredResponse(res, data)) return;
    });
    loadWishlist();
    window.dispatchEvent(new Event("wishlist:updated"));
  };

  useEffect(() => {
    const stored = localStorage.getItem("cart_id") || "";
    setCartId(stored);
  }, []);

  useEffect(() => {
    if (!email) return;
    loadWishlist();
    const onUpdated = () => loadWishlist();
    window.addEventListener("wishlist:updated", onUpdated as EventListener);
    return () => window.removeEventListener("wishlist:updated", onUpdated as EventListener);
  }, [email, loadWishlist]);

  useEffect(() => {
    loadCart(cartId);
    const onUpdated = () => loadCart(localStorage.getItem("cart_id") || "");
    window.addEventListener("cart:updated", onUpdated as EventListener);
    return () => window.removeEventListener("cart:updated", onUpdated as EventListener);
  }, [cartId]);

  if (loading) {
    return (
      <div className="grid gap-3">
        {Array.from({ length: 4 }).map((_, idx) => (
          <div key={idx} className="border border-black/15 rounded-[3px] p-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 border border-black/10 rounded-[3px] bg-black/5 animate-pulse" />
              <div className="grid gap-2">
                <div className="h-3 w-32 bg-black/5 border border-black/10 rounded-[3px] animate-pulse" />
                <div className="h-3 w-20 bg-black/5 border border-black/10 rounded-[3px] animate-pulse" />
              </div>
            </div>
            <div className="h-8 w-16 bg-black/5 border border-black/10 rounded-[3px] animate-pulse" />
          </div>
        ))}
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="border border-black/10 rounded-[3px] p-6 text-sm text-[var(--muted)]">
        Your wishlist is empty.
      </div>
    );
  }

  return (
    <div className="grid gap-3">
      {items.map((p) => {
        const id = p.product_id || p._id;
        const title = p.name || p.title || "Product";
        const price = p.discountedPrice ?? p.selling_price ?? p.price ?? 0;
        const mrp = p.mrp ?? 0;
        const image = p.images?.[0] || p.product_image?.[0] || "";
        const { color, size } = pickDefaultVariant(p);
        const href = buildProductHref({ id: String(id), name: title, color, size });
        const inCart = cartItems.some((item) => String(item.product_id) === String(id));
        return (
          <div key={String(id)} className="flex items-center justify-between gap-5">
            <div className="flex items-center gap-3">
              <a href={href} className="block">
                <div className="w-25 h-25 border border-black/10 rounded-[3px] bg-black/5 overflow-hidden">
                  {image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={image} alt={title} className="w-full h-full object-cover aspect-[3/4]" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-[10px] text-[var(--muted)]">
                      IMG
                    </div>
                  )}
                </div>
              </a>
              <div>
                <div className="text-sm font-semibold">{title}</div>
                <span className="font-semibold text-[var(--muted)]">{"\u20B9"}{price}</span>
                {mrp > price ? <span className="text-xs text-[#999] line-through">{"\u20B9"}{mrp}</span> : null}
                {mrp > price ? (
                  <span className="text-xs font-semibold text-green-700">
                    {Math.round(((mrp - price) / mrp) * 100)}% off
                  </span>
                ) : null}
              </div>
            </div>
            <div className="flex items-center gap-2 flex-wrap md:flex-nowrap">
              <button
                className="btn btn-ghost flex-1 md:flex-none"
                onClick={() => {
                  if (inCart) {
                    localStorage.removeItem("buy_now_item");
                    router.push("/checkout");
                  } else {
                    void addToCart(p);
                  }
                }}
              >
                {inCart ? "Proceed to checkout" : "Add to cart"}
              </button>
              <button className="btn btn-primary text-sm flex-1 md:flex-none" onClick={() => removeWishlist(id)}>
                Remove
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
