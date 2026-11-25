"use client";

import { useEffect, useState } from "react";
import { ShoppingBag, Eye, ArrowRight, ShieldCheck } from "lucide-react";
import { cachedFetch } from "../../utils/cachedFetch";
import { buildProductHref } from "../../utils/productUrl";
import { fetchPublicSettings } from "../../utils/public-settings";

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

export default function FinalCTA() {
  const [product, setProduct] = useState(null);

  useEffect(() => {
    let mounted = true;

    const load = async () => {
      try {
        const settings = await fetchPublicSettings();
        if (settings.homepage?.ctaProduct) {
          if (mounted) setProduct(settings.homepage.ctaProduct);
          return;
        }
      } catch {}

      cachedFetch(PRODUCT_API, undefined, 600000, true)
        .then((r) => r.json())
        .then((data) => {
          if (mounted) setProduct(getProductFromPayload(data));
        })
        .catch(() => undefined);
    };

    load();
    return () => {
      mounted = false;
    };
  }, []);

  const name = product?.name || product?.title || "Our Pure Wellness Blend";
  const selling = Number(product?.selling_price || product?.price || 0);
  const mrp = Number(product?.price || 0);
  const discount =
    mrp > selling && selling > 0
      ? Math.round(((mrp - selling) / mrp) * 100)
      : 0;
  const productHref =
    product?.href ||
    (product?.product_id
      ? buildProductHref({ id: product.product_id, name })
      : "/product");

  const handleBuyNow = () => {
    if (!product?.product_id) return;
    localStorage.setItem(
      "buy_now_item",
      JSON.stringify({
        product_id: product.product_id,
        title: name,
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

  return (
    <section className="bg-[#00370c] text-white py-16 md:py-12 px-5 sm:px-6 lg:px-8 relative overflow-hidden">
      {/* Background ambient lighting */}
      <div
        className="absolute -top-24 -right-24 w-96 h-96 rounded-full opacity-20 blur-3xl"
        style={{ background: "#93d790" }}
        aria-hidden="true"
      />
      <div
        className="absolute -bottom-24 -left-24 w-96 h-96 rounded-full opacity-20 blur-3xl"
        style={{ background: "#25D366" }}
        aria-hidden="true"
      />

      <div className="mx-auto max-w-[1280px] relative z-10 text-center flex flex-col items-center">
        {/* Badge */}
        <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-md px-4 py-1.5 rounded-full border border-white/20 mb-6">
          <ShieldCheck size={16} className="text-[#aef3aa]" />
          <span className="text-[11px] font-bold text-[#aef3aa] uppercase tracking-[0.12em]">
            Start Your Routine Today
          </span>
        </div>

        {/* Heading */}
        <h2
          className="font-serif font-semibold text-white tracking-tight max-w-2xl leading-[1.1] mb-6"
          style={{ fontSize: "clamp(32px, 3.5vw, 54px)" }}
        >
          Elevate your daily wellness with {name}.
        </h2>

        {/* Subtitle */}
        <p className="text-white/80 text-base md:text-lg max-w-lg mb-8 font-normal leading-relaxed">
          Crafted with care, batch-checked for purity, and delivered directly to
          your doorstep.
        </p>

        {/* Price display */}
        {selling > 0 && (
          <div className="flex items-center gap-3 mb-8 bg-white/10 px-5 py-2.5 rounded-full border border-white/15">
            <span className="text-2xl font-black text-white">
              {formatMoney(selling)}
            </span>
            {mrp > selling && (
              <span className="text-sm font-medium text-white/60 line-through">
                {formatMoney(mrp)}
              </span>
            )}
            {discount > 0 && (
              <span className="bg-[#aef3aa] text-[#00370c] text-xs font-bold px-2.5 py-0.5 rounded-full">
                Save {discount}%
              </span>
            )}
          </div>
        )}

        {/* Actions */}
        <div className="flex flex-col sm:flex-row items-center gap-4 w-full sm:w-auto">
          <button
            type="button"
            onClick={handleBuyNow}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-white text-[#00370c] font-semibold text-[15px] px-9 py-4 rounded-full shadow-[0_10px_30px_rgba(0,0,0,0.2)] hover:bg-[#aef3aa] hover:scale-[1.02] active:scale-[0.98] transition-all"
          >
            <ShoppingBag size={18} />
            Buy Now
          </button>
          <a
            href={productHref}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-transparent border border-white/30 text-white font-semibold text-[15px] px-8 py-4 rounded-full hover:border-white/60 hover:bg-white/10 transition-all"
          >
            <Eye size={18} />
            Explore Details
          </a>
        </div>
      </div>
    </section>
  );
}
