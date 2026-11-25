"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ShoppingBag,
  Eye,
  ChevronLeft,
  ChevronRight,
  PackageCheck,
  ShieldCheck,
  Truck,
  CalendarDays,
  Weight,
  Layers,
  Tag,
} from "lucide-react";
import { cachedFetch } from "../../utils/cachedFetch";
import { buildProductHref } from "../../utils/productUrl";
import { optimizeCloudinaryUrl } from "../../utils/mediaUrl";

/* ─── API ────────────────────────────────────────────────── */
const PRODUCT_API = "/api/user/show-product?page=1&limit=1";

/* ─── Helpers ────────────────────────────────────────────── */
const formatMoney = (v) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(v || 0));

const pickHighlight = (product, keys) => {
  const match = product?.key_highlights?.find((item) => {
    const key = String(item.key || "").toLowerCase();
    return keys.some((needle) => key.includes(needle));
  });
  return match?.value || "";
};

function getProductsFromPayload(payload) {
  if (!payload || typeof payload !== "object") return [];
  const d = payload;
  if (Array.isArray(d.products)) return d.products;
  if (Array.isArray(d.data)) return d.data;
  if (d.data && !Array.isArray(d.data) && Array.isArray(d.data.products))
    return d.data.products;
  return [];
}

/* ─── Skeleton ───────────────────────────────────────────── */
function ShowcaseSkeleton() {
  return (
    <section className="bg-[#fafaf2] px-5 py-12 sm:px-6 lg:px-16 xl:px-24 lg:py-20">
      <div className="mx-auto max-w-[1280px]">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-16 items-center">
          <div className="aspect-square w-full animate-pulse rounded-[20px] bg-[#eeeee6]" />
          <div className="space-y-6">
            <div className="h-3 w-24 animate-pulse rounded-full bg-[#eeeee6]" />
            <div className="h-8 w-3/4 animate-pulse rounded-lg bg-[#eeeee6]" />
            <div className="h-5 w-full animate-pulse rounded bg-[#eeeee6]" />
            <div className="h-5 w-4/5 animate-pulse rounded bg-[#eeeee6]" />
            <div className="grid grid-cols-2 gap-4">
              {[1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className="h-16 animate-pulse rounded-xl bg-[#eeeee6]"
                />
              ))}
            </div>
            <div className="flex gap-4">
              <div className="h-12 flex-1 animate-pulse rounded-full bg-[#eeeee6]" />
              <div className="h-12 flex-1 animate-pulse rounded-full bg-[#eeeee6]" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ─── Highlight Pill ─────────────────────────────────────── */
function HighlightPill({ icon: Icon, label, value }) {
  if (!value) return null;
  return (
    <div className="flex items-center gap-2.5 rounded-xl border border-[#c0c9bb]/30 bg-white p-3">
      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-[#eaf3e8] text-[#0c5019]">
        <Icon size={16} strokeWidth={1.8} />
      </span>
      <span className="min-w-0">
        <span className="block text-[10px] font-bold uppercase tracking-wide text-[#717a6e]">
          {label}
        </span>
        <span className="block truncate text-xs font-bold text-[#1a1c18]">
          {value}
        </span>
      </span>
    </div>
  );
}

/* ─── Main Component ─────────────────────────────────────── */
export default function ProductShowcase() {
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [imgIdx, setImgIdx] = useState(0);
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    let mounted = true;
    cachedFetch(PRODUCT_API, undefined, 600000, true)
      .then((r) => r.json())
      .then((data) => {
        const p = getProductsFromPayload(data)[0] || null;
        if (mounted) setProduct(p);
      })
      .catch(() => {
        if (mounted) setProduct(null);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const images = useMemo(() => {
    const list = Array.isArray(product?.product_image)
      ? product.product_image.filter(Boolean)
      : [];
    return list.length ? list : [""];
  }, [product]);

  /* auto-advance */
  useEffect(() => {
    if (images.length <= 1) return;
    const id = setInterval(
      () => setImgIdx((p) => (p + 1) % images.length),
      4500,
    );
    return () => clearInterval(id);
  }, [images.length]);

  /* derived */
  const name = product?.name || product?.title || "Our Wellness Product";
  const selling = Number(product?.selling_price || product?.price || 0);
  const mrp = Number(product?.price || 0);
  const discount =
    mrp > selling && selling > 0
      ? Math.round(((mrp - selling) / mrp) * 100)
      : 0;
  const expiry = product?.expiryDate || pickHighlight(product, ["expiry"]);
  const weight = product?.weight || pickHighlight(product, ["weight", "net"]);
  const dosage = pickHighlight(product, ["dosage", "form"]);
  const stock = Math.max(1, Number(product?.quantity || 1));
  const description = product?.description || "";
  const productHref = product?.product_id
    ? buildProductHref({ id: product.product_id, name })
    : "/product";

  const handleBuyNow = () => {
    if (!product?.product_id) return;
    localStorage.setItem(
      "buy_now_item",
      JSON.stringify({
        product_id: product.product_id,
        title: name,
        qty: quantity,
        price: selling,
        mrp,
        image: images[0] || "",
        color: "",
        size: "",
      }),
    );
    window.location.href = "/checkout";
  };

  if (loading) return <ShowcaseSkeleton />;
  if (!product) return null;

  return (
    <section
      id="product"
      className="bg-[#fafaf2] px-5 py-6 sm:px-6 lg:px-16 xl:px-24 lg:py-10"
    >
      <div className="mx-auto max-w-[1280px]">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-16 xl:gap-20 items-center">
          {/* ── LEFT: Image gallery ── */}
          <div className="group relative aspect-square w-full overflow-hidden rounded-[20px] bg-[#f6faf4] shadow-ambient">
            {images.map((src, i) => (
              <div
                key={i}
                className={`absolute inset-0 flex items-center justify-center transition-opacity duration-600 ${
                  i === imgIdx ? "opacity-100 z-10" : "opacity-0 z-0"
                }`}
                aria-hidden={i !== imgIdx}
              >
                {src ? (
                  <img
                    src={optimizeCloudinaryUrl(src, { width: 700 })}
                    alt={`${name} ${i + 1}`}
                    className="h-full w-full object-contain p-4 scale-[1.02] transition-transform duration-700 group-hover:scale-[1.06]"
                    loading={i === 0 ? "eager" : "lazy"}
                  />
                ) : (
                  <div className="grid place-items-center text-[#717a6e] text-sm font-semibold">
                    Product Image
                  </div>
                )}
              </div>
            ))}

            {/* Arrow controls */}
            {images.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    setImgIdx((p) => (p - 1 + images.length) % images.length)
                  }
                  className="absolute left-3 top-1/2 -translate-y-1/2 z-20 grid h-9 w-9 place-items-center rounded-full bg-white/90 backdrop-blur-sm shadow border border-[#c0c9bb]/20 text-[#0c5019] opacity-0 group-hover:opacity-100 transition-opacity hover:bg-white"
                  aria-label="Previous image"
                >
                  <ChevronLeft size={18} />
                </button>
                <button
                  type="button"
                  onClick={() => setImgIdx((p) => (p + 1) % images.length)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 z-20 grid h-9 w-9 place-items-center rounded-full bg-white/90 backdrop-blur-sm shadow border border-[#c0c9bb]/20 text-[#0c5019] opacity-0 group-hover:opacity-100 transition-opacity hover:bg-white"
                  aria-label="Next image"
                >
                  <ChevronRight size={18} />
                </button>
              </>
            )}

            {/* Dot indicators */}
            {images.length > 1 && (
              <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 flex gap-1.5">
                {images.map((_, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setImgIdx(i)}
                    aria-label={`View image ${i + 1}`}
                    className={`rounded-full transition-all duration-400 ${
                      i === imgIdx
                        ? "w-5 h-1.5 bg-[#0c5019]"
                        : "w-1.5 h-1.5 bg-[#0c5019]/30"
                    }`}
                  />
                ))}
              </div>
            )}

            {/* Best seller badge */}
            <div className="absolute top-4 left-4 z-20 h-[10px] flex items-center bg-white/90 backdrop-blur-sm px-3 py-4 rounded-full border border-[#c0c9bb]/20 shadow-sm">
              <span className="block -translate-y-[1px] text-[10px] leading-none font-bold text-[#0c5019] uppercase">
                Best Seller
              </span>
            </div>
          </div>

          {/* ── RIGHT: Product details ── */}
          <div className="flex flex-col gap-5">
            {/* Name */}
            <div>
              <h2
                className="font-serif text-[#00370c] font-semibold leading-[1.1] tracking-tight"
                style={{ fontSize: "clamp(26px, 2.5vw, 38px)" }}
              >
                {name}
              </h2>
            </div>

            {/* Description */}
            {description && (
              <div
                className="text-[#4d4d4d] text-base leading-relaxed line-clamp-4 [&_b]:font-bold [&_b]:text-[#1a1c18] [&_strong]:font-bold [&_strong]:text-[#1a1c18]"
                dangerouslySetInnerHTML={{ __html: description }}
              />
            )}

            {/* Highlights grid */}
            <div className="grid grid-cols-2 gap-3">
              <HighlightPill
                icon={CalendarDays}
                label="Expiry"
                value={expiry || "Fresh Batch"}
              />
              <HighlightPill
                icon={Weight}
                label="Net Weight"
                value={weight || "Standard Pack"}
              />
              <HighlightPill
                icon={Layers}
                label="Form"
                value={dosage || "Wellness Care"}
              />
              <HighlightPill
                icon={Tag}
                label="Best Value"
                value={discount > 0 ? `${discount}% Off` : "Best Price"}
              />
            </div>

            {/* Price + Quantity */}
            <div className="rounded-[20px] border border-[#c0c9bb]/30 bg-white p-5 space-y-4">
              {/* Price row */}
              <div className="flex items-center gap-3 flex-wrap">
                <span className="text-3xl font-black text-[#0c5019]">
                  {formatMoney(selling * quantity)}
                </span>
                {mrp > selling && (
                  <span className="text-base font-medium text-[#717a6e] line-through">
                    {formatMoney(mrp * quantity)}
                  </span>
                )}
                {discount > 0 && (
                  <span className="rounded-full bg-[#eaf3e8] px-2.5 py-0.5 text-xs font-bold text-[#0c5019] border border-[#0c5019]/15">
                    {discount}% OFF
                  </span>
                )}
              </div>

              {/* Quantity control */}
              <div className="flex items-center justify-between border-t border-[#c0c9bb]/20 pt-4">
                <span className="text-xs font-bold uppercase tracking-wider text-[#717a6e]">
                  Quantity
                </span>
                <div className="flex h-10 items-center rounded-full border border-[#c0c9bb]/40 bg-[#fafaf2] overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="h-full w-10 flex items-center justify-center text-[#0c5019] text-lg font-bold hover:bg-[#eaf3e8] transition-colors"
                    aria-label="Decrease quantity"
                  >
                    −
                  </button>
                  <span className="h-full min-w-[40px] flex items-center justify-center border-x border-[#c0c9bb]/40 px-2 text-sm font-bold text-[#1a1c18]">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.min(stock, q + 1))}
                    className="h-full w-10 flex items-center justify-center text-[#0c5019] text-lg font-bold hover:bg-[#eaf3e8] transition-colors"
                    aria-label="Increase quantity"
                  >
                    +
                  </button>
                </div>
              </div>
            </div>

            {/* Action buttons */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={handleBuyNow}
                className="flex items-center justify-center gap-2 bg-[#0c5019] text-white font-semibold text-[15px] py-4 rounded-full shadow-[0_10px_25px_rgba(12,80,25,0.25)] hover:bg-[#00370c] hover:-translate-y-0.5 transition-all active:scale-[0.98]"
              >
                <ShoppingBag size={18} />
                Buy Now
              </button>
              <a
                href={productHref}
                className="flex items-center justify-center gap-2 bg-transparent border border-[#0c5019]/25 text-[#0c5019] font-semibold text-[15px] py-4 rounded-full hover:border-[#0c5019]/50 hover:bg-[#eaf3e8]/40 transition-all"
              >
                <Eye size={18} />
                View Details
              </a>
            </div>

            {/* Trust micro-badges */}
            <div className="flex items-center justify-between pt-1 text-xs text-[#717a6e] flex-wrap gap-3">
              <span className="flex items-center gap-1.5">
                <ShieldCheck size={15} className="text-[#0c5019]" />
                100% Authentic
              </span>
              <span className="flex items-center gap-1.5">
                <Truck size={15} className="text-[#0c5019]" />
                Fast Delivery
              </span>
              <span className="flex items-center gap-1.5">
                <PackageCheck size={15} className="text-[#0c5019]" />
                Quality Checked
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
