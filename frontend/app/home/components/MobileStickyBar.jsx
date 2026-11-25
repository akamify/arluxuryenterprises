"use client";

import { useEffect, useState } from "react";
import { ShoppingBag } from "lucide-react";
import { cachedFetch } from "../../utils/cachedFetch";

const PRODUCT_API = "/api/user/show-product?page=1&limit=1";

const formatMoney = (v) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(v || 0));

function getProductFromPayload(payload) {
  if (!payload || typeof payload !== "object") return null;
  const d = payload;
  const list = Array.isArray(d.products)
    ? d.products
    : Array.isArray(d.data)
      ? d.data
      : d.data?.products;
  return list?.[0] || null;
}

/**
 * Mobile-only sticky purchase bar fixed to the bottom of the viewport.
 * Hidden on md+ screens.
 * Positioned above the floating WhatsApp button.
 */
export default function MobileStickyBar() {
  const [product, setProduct] = useState(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    cachedFetch(PRODUCT_API, undefined, 600000, true)
      .then((r) => r.json())
      .then((data) => setProduct(getProductFromPayload(data)))
      .catch(() => undefined);
  }, []);

  /* Show bar after a short scroll */
  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 320);
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const handleBuyNow = () => {
    if (!product?.product_id) return;
    const selling = Number(product.selling_price || product.price || 0);
    const mrp = Number(product.price || 0);
    localStorage.setItem(
      "buy_now_item",
      JSON.stringify({
        product_id: product.product_id,
        title: product.name || product.title || "",
        qty: 1,
        price: selling,
        mrp,
        image: product.product_image?.[0] || "",
        color: "",
        size: "",
      }),
    );
    window.location.href = "/checkout";
  };

  const selling = Number(product?.selling_price || product?.price || 0);

  /* Don't render at all on server, or if no product */
  if (!product) return null;

  return (
    <nav
      className={`fixed bottom-0 left-0 right-0 z-[45] md:hidden transition-transform duration-300 ease-in-out ${
        visible ? "translate-y-0" : "translate-y-full"
      }`}
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      aria-label="Purchase bar"
    >
      <div className="flex items-center justify-between gap-3 bg-[#eeeee6] border-t border-[#c0c9bb]/20 shadow-lg px-5 py-3.5">
        {/* Price */}
        <div className="flex flex-col min-w-0">
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#717a6e]">
            Price
          </span>
          <span className="text-xl font-black text-[#00370c] leading-tight">
            {selling > 0 ? formatMoney(selling) : "—"}
          </span>
        </div>

        {/* Buy Now */}
        <button
          type="button"
          onClick={handleBuyNow}
          className="flex items-center gap-2 bg-[#0c5019] text-white font-semibold text-[15px] px-7 py-3 rounded-full shadow-[0_8px_20px_rgba(12,80,25,0.3)] active:scale-95 transition-all hover:bg-[#00370c]"
        >
          <ShoppingBag size={18} />
          Buy Now
        </button>
      </div>
    </nav>
  );
}
