"use client";

import { useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Eye,
  IndianRupee,
  PackageCheck,
  ShieldCheck,
  ShoppingBag,
  Truck,
  Weight,
} from "lucide-react";
import { cachedFetch } from "../../utils/cachedFetch";
import { buildProductHref } from "../../utils/productUrl";
import { optimizeCloudinaryUrl } from "../../utils/mediaUrl";

type Highlight = { key?: string; value?: string };

type Product = {
  _id?: string;
  product_id?: number | string;
  name?: string;
  title?: string;
  sku?: string;
  price?: number;
  selling_price?: number;
  quantity?: number;
  product_image?: string[];
  description?: string;
  key_highlights?: Highlight[];
  expiryDate?: string;
  weight?: string;
  avgRating?: number;
  reviewCount?: number;
};

const PRODUCT_ENDPOINT = "/api/user/show-product?page=1&limit=1";

const formatMoney = (value?: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(value || 0));

const pickHighlight = (product: Product | null, keys: string[]) => {
  const match = product?.key_highlights?.find((item) => {
    const key = String(item.key || "").toLowerCase();
    return keys.some((needle) => key.includes(needle));
  });
  return match?.value || "";
};

function normalizeProduct(raw: unknown): Product | null {
  if (!raw || typeof raw !== "object") return null;
  return raw as Product;
}

function getProductsFromPayload(payload: unknown): Product[] {
  if (!payload || typeof payload !== "object") return [];
  const data = payload as { products?: Product[]; data?: { products?: Product[] } | Product[] };
  if (Array.isArray(data.products)) return data.products;
  if (Array.isArray(data.data)) return data.data;
  if (data.data && !Array.isArray(data.data) && Array.isArray(data.data.products)) return data.data.products;
  return [];
}

export default function SingleProductShowcase() {
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      try {
        const response = await cachedFetch(PRODUCT_ENDPOINT, undefined, 600000, true);
        const payload = await response.json();
        const nextProduct = normalizeProduct(getProductsFromPayload(payload)[0]);
        if (mounted) setProduct(nextProduct);
      } catch {
        if (mounted) setProduct(null);
      } finally {
        if (mounted) setLoading(false);
      }
    };

    load();
    return () => {
      mounted = false;
    };
  }, []);

  const mediaItems = useMemo(() => {
    const list = Array.isArray(product?.product_image) ? product.product_image.filter(Boolean) : [];
    return list.length ? list.map((src) => ({ type: "image", src })) : [{ type: "image", src: "" }];
  }, [product?.product_image]);

  useEffect(() => {
    if (mediaItems.length <= 1) return;
    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % mediaItems.length);
    }, 4500);

    return () => clearInterval(interval);
  }, [mediaItems.length]);

  const name = product?.name || product?.title || "Jeevan Wellness Product";
  const mrp = Number(product?.price || 0);
  const selling = Number(product?.selling_price || product?.price || 0);
  const discount = mrp > selling ? Math.round(((mrp - selling) / mrp) * 100) : 0;
  const expiry = product?.expiryDate || pickHighlight(product, ["expiry"]);
  const weight = product?.weight || pickHighlight(product, ["weight", "net"]);
  const dosage = pickHighlight(product, ["dosage", "form"]);
  const description = product?.description || "Experience natural purity and daily wellness support crafted with care.";
  const stock = Math.max(1, Number(product?.quantity || 1));
  const productHref = product?.product_id
    ? buildProductHref({ id: product.product_id, name })
    : "/product";

  const nextSlide = () => setCurrentIndex((prev) => (prev + 1) % mediaItems.length);
  const prevSlide = () => setCurrentIndex((prev) => (prev - 1 + mediaItems.length) % mediaItems.length);
  const handleBuyNow = () => {
    if (!product?.product_id) return;
    localStorage.setItem("buy_now_item", JSON.stringify({
      product_id: product.product_id,
      title: name,
      qty: quantity,
      price: selling,
      mrp,
      image: product.product_image?.[0] || "",
      color: "",
      size: "",
    }));
    window.location.href = "/checkout";
  };

  if (loading) {
    return (
      <section id="product" className="bg-white px-4 py-6 font-sans text-slate-900 sm:px-6 lg:px-8 lg:py-8">
        <div className="mx-auto max-w-6xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_18px_45px_-24px_rgba(12,80,25,0.45)]">
          <div className="grid grid-cols-1 lg:grid-cols-2">
            <div className="relative flex aspect-square w-full items-center justify-center overflow-hidden bg-[#f6faf4] p-4 sm:p-6">
              <div className="h-full w-full animate-pulse rounded-2xl bg-[linear-gradient(90deg,#e5e7eb_0%,#f3f4f6_50%,#e5e7eb_100%)]" />
            </div>

            <div className="flex flex-col justify-between border-t border-slate-200 p-5 sm:p-7 lg:border-l lg:border-t-0">
              <div className="mb-5 space-y-2">
                <div className="h-3 w-24 animate-pulse rounded-full bg-slate-200" />
                <div className="h-8 w-3/4 animate-pulse rounded-lg bg-slate-200" />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="h-28 animate-pulse rounded-xl bg-slate-200 sm:col-span-2" />
                <div className="h-28 animate-pulse rounded-xl bg-slate-200" />
                <div className="h-28 animate-pulse rounded-xl bg-slate-200" />

                <div className="grid gap-3 sm:col-span-2 sm:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
                  <div className="h-12 animate-pulse rounded-lg bg-slate-200" />
                  <div className="h-12 animate-pulse rounded-lg bg-slate-200" />
                </div>
              </div>

              <div className="mt-5 flex items-center justify-around border-t border-slate-200 pt-4">
                <div className="h-4 w-24 animate-pulse rounded-full bg-slate-200" />
                <div className="h-4 w-24 animate-pulse rounded-full bg-slate-200" />
              </div>
            </div>
          </div>
        </div>
      </section>
    );
  }

  if (!product) {
    return (
      <section id="product" className="mx-auto max-w-4xl px-4 py-16 text-center text-white">
        <PackageCheck size={32} className="mx-auto mb-2 text-gray-500" />
        <p className="text-base font-semibold text-gray-400">No product is published yet.</p>
      </section>
    );
  }

  return (
    <section id="product" className="bg-white px-4 py-6 font-sans text-slate-900 sm:px-6 lg:px-8 lg:py-8">
      <div className="mx-auto max-w-6xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_18px_45px_-24px_rgba(12,80,25,0.45)]">
        <div className="grid grid-cols-1 items-stretch lg:grid-cols-2">

          {/* LEFT COLUMN: Hero Product Media / Image Carousel */}
          <div className="group relative flex aspect-square w-full min-w-0 items-center justify-center overflow-hidden bg-[#f6faf4]">
            <div className="relative h-full w-full overflow-hidden">
              {mediaItems.map((item, index) => (
                <div
                  key={index}
                  className={`absolute inset-0 flex items-center justify-center transition-opacity duration-500 ${index === currentIndex ? "z-10 opacity-100" : "pointer-events-none z-0 opacity-0"
                    }`}
                  aria-hidden={index !== currentIndex}
                >
                  {item.src ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={optimizeCloudinaryUrl(item.src, { width: 700 })}
                      alt={`${name} ${index + 1}`}
                      className="h-full w-full scale-[1.05] object-contain drop-shadow-2xl transition-transform duration-500 group-hover:scale-[1.07] md:scale-100 md:group-hover:scale-[1.03]"
                      loading={index === 0 ? "eager" : "lazy"}
                    />
                  ) : (
                    <div className="grid h-full w-full place-items-center text-sm font-semibold text-gray-500">
                      Product Image
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Slider Controls (Arrow Buttons on the right edge, matching image design) */}
            {mediaItems.length > 1 && (
              <div className="pointer-events-none absolute right-4 top-1/2 z-[40] hidden -translate-y-1/2 flex-col gap-2 opacity-0 transition-opacity duration-200 group-hover:opacity-100 md:flex">
                <button
                  onClick={(e) => { e.stopPropagation(); prevSlide(); }}
                  className="pointer-events-auto rounded-full bg-[#0c5019] p-2 text-white shadow-lg hover:bg-[#0c5019]"
                  aria-label="Previous image"
                >
                  <ChevronLeft size={20} />
                </button>
                <button
                  onClick={(e) => { e.stopPropagation(); nextSlide(); }}
                  className="pointer-events-auto rounded-full bg-[#0c5019] p-2 text-white shadow-lg hover:bg-[#0c5019]"
                  aria-label="Next image"
                >
                  <ChevronRight size={20} />
                </button>
              </div>
            )}
          </div>

          {/* RIGHT COLUMN: Header + 2x2 Info Grid */}
          <div className="flex flex-col justify-between border-t border-slate-200 p-5 sm:p-7 lg:border-l lg:border-t-0">

            {/* Header Section */}
            <div className="mb-5">
              <p className="text-[10px] font-black uppercase tracking-[0.18em] text-[#0c5019]">
                Featured wellness pick
              </p>
              <h1 className="mt-1 text-2xl font-black tracking-tight text-slate-950 sm:text-3xl">
                {name}
              </h1>
            </div>

            {/* 2x2 Grid Section */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">

              {/* Top-Left Box: Highlights / Taste Profile */}
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 sm:col-span-2">
                <h3 className="mb-3 text-xs font-black uppercase tracking-wider text-slate-500">
                  Product Highlights
                </h3>
                <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                  <ShowcaseHighlight icon={<CalendarDays size={17} />} label="Expiry Date" value={expiry || "Fresh Batch"} />
                  <ShowcaseHighlight icon={<Weight size={17} />} label="Net Weight" value={weight || "Standard Pack"} />
                  <ShowcaseHighlight icon={<PackageCheck size={17} />} label="Dosage Form" value={dosage || "Wellness Care"} />
                  <ShowcaseHighlight icon={<IndianRupee size={17} />} label="Best Value" value={discount > 0 ? `${discount}% Off` : "Guaranteed Rate"} />
                </div>
              </div>

              {/* Top-Right Box: Description / Pairs With */}
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <h3 className="mb-2 text-xs font-black uppercase tracking-wider text-slate-500">
                  About This Item
                </h3>
                <div
                  className="line-clamp-5 text-xs leading-relaxed text-slate-600 [&_b]:font-bold [&_b]:text-slate-800 [&_strong]:font-bold [&_strong]:text-slate-800"
                  dangerouslySetInnerHTML={{ __html: description }}
                />
              </div>

              {/* Independent pricing card */}
              <div className="rounded-xl border border-[#dcebd9] bg-[#f8fbf7] p-4 sm:col-span-1">
                <p className="mb-1 text-[10px] font-black uppercase tracking-[0.16em] text-slate-400">
                  Total Price
                </p>
                <div className="flex items-center gap-x-3 gap-y-1">
                  <span className="text-3xl font-black text-[#0c5019]">{formatMoney(selling * quantity)}</span>
                  {mrp > selling && (
                    <span className="text-sm font-semibold text-slate-400 line-through">
                      {formatMoney(mrp * quantity)}
                    </span>
                  )}
                  {discount > 0 && (
                    <span className="rounded bg-[#eaf3e8] px-2 py-0.5 text-[10px] font-bold text-[#0c5019]">
                      {discount}% OFF
                    </span>
                  )}
                </div>
                <div className="mt-4 flex items-center justify-between gap-3 border-t border-[#dcebd9] pt-3">
                  <span className="text-[10px] font-black uppercase tracking-wider text-slate-500">Quantity</span>
                  <div className="flex h-9 items-center rounded-lg border border-slate-200 bg-white">
                    <button type="button" onClick={() => setQuantity((value) => Math.max(1, value - 1))} className="grid h-full w-9 place-items-center rounded-none bg-transparent text-base text-slate-700 transition-colors focus:text-slate-700 focus:outline-none active:text-slate-700 md:hover:bg-[#0c5019] md:hover:text-white" aria-label="Decrease quantity">−</button>
                    <span className="grid h-full min-w-9 place-items-center border-x border-slate-200 px-2 text-sm font-bold text-slate-900">{quantity}</span>
                    <button type="button" onClick={() => setQuantity((value) => Math.min(stock, value + 1))} className="grid h-full w-9 place-items-center rounded-none bg-transparent text-base text-slate-700 transition-colors focus:text-slate-700 focus:outline-none active:text-slate-700 md:hover:bg-[#0c5019] md:hover:text-white" aria-label="Increase quantity">+</button>
                  </div>
                </div>
              </div>

              {/* Separate action row: View Product on the left, Buy Now on the right */}
              <div className="grid gap-3 sm:col-span-2 sm:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
                <div className="rounded-xl border border-slate-200 bg-white p-4">
                  <a
                    href={productHref}
                    className="flex h-12 w-full items-center justify-center gap-2 rounded-lg border border-[#0c5019] bg-white px-4 text-sm font-bold uppercase tracking-wide text-[#0c5019] transition hover:bg-[#0c5019] hover:text-white active:scale-[0.98]"
                  >
                    <Eye size={18} />
                    View
                  </a>
                </div>

                <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <button
                    type="button"
                    onClick={handleBuyNow}
                    className="flex h-12 w-full items-center justify-between rounded-lg bg-[#0c5019] px-4 font-bold text-white transition-all hover:bg-[#0c5019] active:scale-[0.98]"
                  >
                    <span className="mx-auto flex items-center gap-2 uppercase tracking-wide text-sm">
                      <ShoppingBag size={18} />
                      Buy Now
                    </span>
                  </button>
                </div>
              </div>

            </div>

            {/* Bottom Trust Badges */}
            <div className="mt-5 flex items-center justify-around border-t border-slate-200 pt-4 text-xs text-slate-500">
              <span className="flex items-center gap-1.5">
                <ShieldCheck size={16} className="text-[#0c5019]" /> 100% Authentic
              </span>
              <span className="flex items-center gap-1.5">
                <Truck size={16} className="text-[#0c5019]" /> Fast Delivery
              </span>
            </div>

          </div>

        </div>
      </div>
    </section>
  );
}

function ShowcaseHighlight({
  icon,
  label,
  value,
}: {
  icon: ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex min-w-0 items-center gap-2 rounded-lg border border-slate-200 bg-white p-2.5">
      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-md bg-[#eaf3e8] text-[#0c5019]">
        {icon}
      </span>
      <span className="min-w-0">
        <span className="block truncate text-[10px] font-bold uppercase tracking-wide text-slate-400">{label}</span>
        <span className="block truncate text-xs font-bold text-slate-800">{value}</span>
      </span>
    </div>
  );
}
