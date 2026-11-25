"use client";

import { useEffect, useRef, useState } from "react";
import { ShoppingBag, Eye } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { cachedFetch } from "../../utils/cachedFetch";
import { optimizeCloudinaryUrl } from "../../utils/mediaUrl";
import { buildProductHref } from "../../utils/productUrl";

/* ─── Types ─────────────────────────────────────────────── */
const BANNER_API = "/api/admin/banners/public";
const PRODUCT_API = "/api/user/show-product?page=1&limit=1";

const limitText = (value, max) =>
  String(value || "")
    .trim()
    .slice(0, max);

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

function formatMoney(value) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(value || 0));
}

/* ─── Skeleton ─────────────────────────────────────────── */
function HeroSkeleton() {
  return (
    <section
      className="relative w-full overflow-hidden bg-[#fafaf2] pt-2 md:pt-4 pb-0 my-0"
      aria-busy="true"
    >
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-6 xl:px-8">
        {/* Mobile Skeleton */}
        <div className="flex md:hidden flex-col items-start gap-3.5 pt-0 pb-0">
          <div className="h-6 w-40 animate-pulse rounded-full bg-[#eaf3e8]" />
          <div className="w-full relative aspect-[16/10] max-h-[260px] rounded-2xl overflow-hidden bg-[#f6faf4] shadow-sm my-1">
            <div className="h-full w-full animate-pulse bg-[linear-gradient(90deg,#eef3ea_0%,#f8fbf7_50%,#eef3ea_100%)]" />
          </div>
          <div className="w-full space-y-2">
            <div className="h-9 w-10/12 animate-pulse rounded-lg bg-[#eeeee6]" />
            <div className="h-4 w-full animate-pulse rounded bg-[#eeeee6]" />
            <div className="h-4 w-8/12 animate-pulse rounded bg-[#eeeee6]" />
          </div>
          <div className="flex items-center gap-3">
            <div className="h-8 w-28 animate-pulse rounded-full bg-[#eaf3e8]" />
            <div className="h-5 w-16 animate-pulse rounded-full bg-[#eeeee6]" />
          </div>
          <div className="flex w-full flex-col gap-2.5 pt-1">
            <div className="h-12 w-full animate-pulse rounded-full bg-[#0c5019]/20" />
            <div className="h-12 w-full animate-pulse rounded-full bg-white/90" />
          </div>
          <div className="h-4 w-56 animate-pulse rounded-full bg-[#eeeee6]" />
        </div>

        {/* Desktop Skeleton Card */}
        <div className="hidden md:block relative w-full overflow-hidden rounded-[28px] border border-[#0c5019]/15 bg-[#f6faf4]/50 p-6 lg:p-8 my-2">
          <div className="flex flex-row items-center min-h-[360px] lg:min-h-[400px] gap-10">
            <div className="flex-1 flex max-w-xl flex-col items-start gap-5">
              <div className="h-7 w-44 animate-pulse rounded-full bg-[#eaf3e8]" />
              <div className="w-full space-y-4">
                <div className="h-12 w-10/12 animate-pulse rounded-xl bg-[#eeeee6]" />
                <div className="h-12 w-7/12 animate-pulse rounded-xl bg-[#eeeee6]" />
                <div className="h-5 w-9/12 animate-pulse rounded bg-[#eeeee6]" />
                <div className="h-5 w-6/12 animate-pulse rounded bg-[#eeeee6]" />
              </div>
              <div className="flex items-center gap-3">
                <div className="h-8 w-32 animate-pulse rounded-full bg-[#eaf3e8]" />
                <div className="h-5 w-20 animate-pulse rounded-full bg-[#eeeee6]" />
                <div className="h-5 w-16 animate-pulse rounded-full bg-[#eaf3e8]" />
              </div>
              <div className="flex flex-row items-center gap-3 pt-1">
                <div className="h-12 w-36 animate-pulse rounded-full bg-[#0c5019]/20" />
                <div className="h-12 w-36 animate-pulse rounded-full bg-white/80" />
              </div>
              <div className="h-4 w-64 animate-pulse rounded-full bg-[#eeeee6]" />
            </div>

            <div className="flex-1 min-h-[360px]">
              <div className="ml-auto h-[340px] w-full max-w-xl animate-pulse rounded-[24px] bg-[linear-gradient(90deg,#eef3ea_0%,#f8fbf7_50%,#eef3ea_100%)]" />
            </div>
          </div>
        </div>
      </div>
      <div className="relative z-20 flex items-center justify-center gap-2 pt-3 sm:pb-3">
        <div className="h-2 w-7 animate-pulse rounded-full bg-[#0c5019]/25" />
        <div className="h-2 w-2 animate-pulse rounded-full bg-[#0c5019]/20" />
        <div className="h-2 w-2 animate-pulse rounded-full bg-[#0c5019]/20" />
      </div>
    </section>
  );
}

/* ─── Component ─────────────────────────────────────────── */
export default function HeroSection() {
  const [banners, setBanners] = useState([]);
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [slideIdx, setSlideIdx] = useState(0);
  const [hovering, setHovering] = useState(false);
  const intervalRef = useRef(null);

  /* load banner + product in parallel */
  useEffect(() => {
    let mounted = true;

    const loadAll = async () => {
      try {
        const [bannerRes, productRes] = await Promise.allSettled([
          cachedFetch(BANNER_API, undefined, 600000, true),
          cachedFetch(PRODUCT_API, undefined, 600000, true),
        ]);

        if (bannerRes.status === "fulfilled" && bannerRes.value.ok) {
          const data = await bannerRes.value.json();
          const mapped = (data?.banners || [])
            .filter((b) => b.imageUrl && b.targetUrl)
            .slice(0, 6)
            .map((b, i) => ({
              desktopSrc: b.imageUrl,
              mobileSrc: b.mobileImageUrl || b.imageUrl,
              alt: b.title || `Banner ${i + 1}`,
              href: b.targetUrl,
              title: limitText(b.title, 20),
              subtitle: limitText(b.subtitle, 55),
              badgeText: limitText(b.badgeText, 30),
              product: b.product || null,
            }));
          if (mounted && mapped.length) {
            setBanners(mapped);
          }
        }

        if (productRes.status === "fulfilled" && productRes.value.ok) {
          const data = await productRes.value.json();
          const p = getProductFromPayload(data);
          if (mounted) setProduct(p);
        }
      } catch {}
      if (mounted) setLoading(false);
    };

    loadAll();
    return () => {
      mounted = false;
    };
  }, []);

  /* auto-advance banner */
  useEffect(() => {
    if (banners.length <= 1 || hovering) return;
    intervalRef.current = setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % banners.length);
    }, 5000);
    return () => clearInterval(intervalRef.current);
  }, [banners.length, hovering]);

  useEffect(() => {
    banners.forEach((banner) => {
      [banner.desktopSrc, banner.mobileSrc].filter(Boolean).forEach((src) => {
        const image = new Image();
        image.decoding = "async";
        image.src = optimizeCloudinaryUrl(src, {
          width: src === banner.mobileSrc ? 800 : 1440,
        });
      });
    });
  }, [banners]);

  const currentBanner = banners[slideIdx];
  const currentProduct = currentBanner?.product || product;

  /* product data */
  const name = currentProduct?.name || currentProduct?.title || "";
  const selling = Number(
    currentProduct?.selling_price || currentProduct?.price || 0,
  );
  const mrp = Number(currentProduct?.price || 0);
  const discount =
    mrp > selling && selling > 0
      ? Math.round(((mrp - selling) / mrp) * 100)
      : 0;
  const productHref =
    currentProduct?.href ||
    (currentProduct?.product_id
      ? buildProductHref({
          id: currentProduct.product_id,
          name,
          slug: currentProduct.slug,
        })
      : "/product");
  const productImg = currentProduct?.product_image?.[0] || "";

  const handleBuyNow = () => {
    if (!currentProduct?.product_id) return;
    localStorage.setItem(
      "buy_now_item",
      JSON.stringify({
        product_id: currentProduct.product_id,
        title: name,
        qty: 1,
        price: selling,
        mrp,
        image: productImg,
        color: "",
        size: "",
      }),
    );
    window.location.href = "/checkout";
  };

  const hasBanners = banners.length > 0;
  const hasBannerContent =
    hasBanners && (currentBanner?.title || currentBanner?.subtitle);

  if (loading && !hasBanners && !product) return <HeroSkeleton />;

  /* ── Hero content ── */
  const heroLabel =
    limitText(currentBanner?.badgeText, 30) || "Premium Wellness";
  const heroHeading = hasBannerContent
    ? limitText(currentBanner.title, 20) || "Daily clarity, bottled."
    : name || "Daily clarity, bottled.";
  const heroSubtitle = hasBannerContent
    ? limitText(currentBanner.subtitle, 55) ||
      "A carefully formulated wellness product for every day."
    : "A carefully formulated wellness product crafted for your daily well-being.";

  /* Hero background image */
  const desktopBg = hasBanners
    ? optimizeCloudinaryUrl(currentBanner.desktopSrc, { width: 1440 })
    : productImg
      ? optimizeCloudinaryUrl(productImg, { width: 1440 })
      : "";
  const mobileBg = hasBanners
    ? optimizeCloudinaryUrl(currentBanner.mobileSrc, { width: 800 })
    : productImg
      ? optimizeCloudinaryUrl(productImg, { width: 800 })
      : "";
  const mobileSlides = hasBanners
    ? banners.map((banner) => ({
        src: optimizeCloudinaryUrl(banner.mobileSrc, { width: 800 }),
        alt: banner.alt || heroHeading,
      }))
    : mobileBg
      ? [{ src: mobileBg, alt: heroHeading }]
      : [];
  const desktopSlides = hasBanners
    ? banners.map((banner) => ({
        src: optimizeCloudinaryUrl(banner.desktopSrc, { width: 1440 }),
        alt: banner.alt || heroHeading,
      }))
    : desktopBg
      ? [{ src: desktopBg, alt: heroHeading }]
      : [];

  return (
    <section
      className="relative w-full overflow-hidden bg-[#fafaf2] pt-2 md:pt-4 pb-0 my-0"
      onMouseEnter={() => setHovering(true)}
      onMouseLeave={() => setHovering(false)}
    >
      <div className="relative z-10 mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-6 xl:px-8">
        {/* ── MOBILE VIEW (< md) ── */}
        <div className="flex md:hidden flex-col items-start gap-3.5 pt-0 pb-0">
          {/* Badge at top */}
          <div className="inline-flex items-center gap-2 bg-[#eaf3e8] px-3.5 py-1 rounded-full border border-[#0c5019]/10">
            <span className="w-2 h-2 rounded-full bg-[#0c5019] animate-pulse" />
            <span className="text-[11px] font-bold text-[#0c5019] uppercase tracking-[0.12em]">
              {heroLabel}
            </span>
          </div>

          {/* Mobile Image (Animated smooth entrance) */}
          {mobileSlides.length > 0 && (
            <div className="w-full relative aspect-[16/10] max-h-[260px] rounded-2xl overflow-hidden bg-[#f6faf4] shadow-sm my-1">
              {mobileSlides.map((slide, index) => (
                <img
                  key={`${slide.src}-${index}`}
                  src={slide.src}
                  alt={index === slideIdx ? slide.alt : ""}
                  aria-hidden={index === slideIdx ? undefined : "true"}
                  loading={index === 0 ? "eager" : "lazy"}
                  decoding="async"
                  fetchPriority={index === 0 ? "high" : "auto"}
                  className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ease-out ${
                    index === slideIdx ? "opacity-100" : "opacity-0"
                  }`}
                />
              ))}
            </div>
          )}

          {/* Animated Heading & Subtitle Text */}
          <AnimatePresence mode="wait">
            <motion.div
              key={slideIdx}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              className="space-y-2"
            >
              <h1
                className="font-serif text-[#00370c] font-semibold leading-[1.08] tracking-tight"
                style={{
                  fontSize: "clamp(28px, 7vw, 36px)",
                  letterSpacing: "-0.02em",
                }}
              >
                {heroHeading}
              </h1>

              <p className="text-[#4d4d4d] text-sm leading-[1.55]">
                {heroSubtitle}
              </p>
            </motion.div>
          </AnimatePresence>

          {/* Price badge */}
          {selling > 0 && (
            <div className="flex items-center gap-3">
              <span className="text-2xl font-black text-[#0c5019]">
                {formatMoney(selling)}
              </span>
              {mrp > selling && (
                <span className="text-sm text-[#4d4d4d] line-through font-medium">
                  {formatMoney(mrp)}
                </span>
              )}
              {discount > 0 && (
                <span className="bg-[#eaf3e8] text-[#0c5019] text-xs font-bold px-2.5 py-0.5 rounded-full border border-[#0c5019]/15">
                  {discount}% OFF
                </span>
              )}
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex flex-col items-stretch gap-2.5 w-full pt-1">
            <button
              type="button"
              onClick={handleBuyNow}
              className="inline-flex items-center justify-center gap-2 bg-[#0c5019] text-white text-[15px] font-semibold py-3.5 rounded-full shadow-[0_8px_20px_rgba(12,80,25,0.25)] active:scale-[0.98] transition-all"
            >
              <ShoppingBag size={18} />
              Buy Now
            </button>
            <a
              href={productHref}
              className="inline-flex items-center justify-center gap-2 bg-white/90 border border-[#0c5019]/25 text-[#0c5019] text-[15px] font-semibold py-3.5 rounded-full hover:bg-[#eaf3e8] transition-all"
            >
              <Eye size={18} />
              View Details
            </a>
          </div>

          {/* Trust microcopy */}
          <div className="flex items-center gap-2 text-xs text-[#4d4d4d] font-medium pt-0.5">
            <div className="flex">
              {[1, 2, 3, 4, 5].map((s) => (
                <svg
                  key={s}
                  className="w-3.5 h-3.5 text-amber-400 fill-current"
                  viewBox="0 0 20 20"
                  aria-hidden="true"
                >
                  <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                </svg>
              ))}
            </div>
            <span>Trusted by thousands of customers</span>
          </div>
        </div>

        {/* ── DESKTOP VIEW CARD (≥ md) ── */}
        <div className="hidden md:block relative w-full overflow-hidden rounded-[28px] border border-[#0c5019]/15 bg-[#f6faf4] shadow-[0_4px_24px_rgba(12,80,25,0.05)]">
          {/* Desktop Background Image inside rounded container */}
          {desktopSlides.length > 0 && (
            <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
              {desktopSlides.map((slide, index) => (
                <img
                  key={`${slide.src}-${index}`}
                  src={slide.src}
                  alt=""
                  aria-hidden="true"
                  loading={index === 0 ? "eager" : "lazy"}
                  decoding="async"
                  fetchPriority={index === 0 ? "high" : "auto"}
                  className={`absolute inset-0 h-full w-full object-cover object-right transition-opacity duration-500 ease-out ${
                    index === slideIdx ? "opacity-100" : "opacity-0"
                  }`}
                />
              ))}

              <div
                className="absolute inset-0 bg-gradient-to-r from-[#f6faf4] via-[#f6faf4]/75 via-20% to-transparent to-50%"
                aria-hidden="true"
              />
            </div>
          )}

          {/* Desktop Content inside rounded box */}
          <div className="relative z-10 flex flex-row items-start px-8 lg:px-10 pt-6 lg:pt-8 pb-8 lg:pb-10 min-h-[360px] lg:min-h-[390px] gap-10">
            {/* Left: Text & Actions */}
            <div className="flex-1 flex flex-col items-start gap-4 max-w-xl">
              <div className="inline-flex items-center gap-2 bg-[#eaf3e8]/90 backdrop-blur-md px-3.5 py-1.5 rounded-full border border-[#0c5019]/10 shadow-sm">
                <span className="w-2 h-2 rounded-full bg-[#0c5019] animate-pulse" />
                <span className="text-[11px] font-bold text-[#0c5019] uppercase tracking-[0.12em]">
                  {heroLabel}
                </span>
              </div>

              <AnimatePresence mode="wait">
                <motion.div
                  key={slideIdx}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                  className="space-y-4"
                >
                  <h1
                    className="font-serif text-[#00370c] font-semibold leading-[1.08] tracking-tight"
                    style={{
                      fontSize: "clamp(32px, 3.2vw, 52px)",
                      letterSpacing: "-0.02em",
                    }}
                  >
                    {heroHeading}
                  </h1>

                  <p
                    className="text-[#4d4d4d] leading-[1.6] max-w-md"
                    style={{ fontSize: "clamp(15px, 1vw, 17px)" }}
                  >
                    {heroSubtitle}
                  </p>
                </motion.div>
              </AnimatePresence>

              {selling > 0 && (
                <div className="flex items-center gap-3">
                  <span className="text-2xl font-black text-[#0c5019]">
                    {formatMoney(selling)}
                  </span>
                  {mrp > selling && (
                    <span className="text-sm text-[#4d4d4d] line-through font-medium">
                      {formatMoney(mrp)}
                    </span>
                  )}
                  {discount > 0 && (
                    <span className="bg-[#eaf3e8] text-[#0c5019] text-xs font-bold px-2.5 py-0.5 rounded-full border border-[#0c5019]/15">
                      {discount}% OFF
                    </span>
                  )}
                </div>
              )}

              <div className="flex flex-row items-center gap-3 w-auto pt-1">
                <button
                  type="button"
                  onClick={handleBuyNow}
                  className="inline-flex items-center justify-center gap-2 bg-[#0c5019] text-white text-[15px] font-semibold px-7 py-3.5 rounded-full shadow-[0_8px_20px_rgba(12,80,25,0.25)] hover:bg-[#00370c] hover:-translate-y-0.5 active:scale-[0.98] transition-all"
                >
                  <ShoppingBag size={18} />
                  Buy Now
                </button>
                <a
                  href={productHref}
                  className="inline-flex items-center justify-center gap-2 bg-white/80 backdrop-blur-sm border border-[#0c5019]/25 text-[#0c5019] text-[15px] font-semibold px-7 py-3.5 rounded-full hover:border-[#0c5019]/50 hover:bg-[#eaf3e8] transition-all"
                >
                  <Eye size={18} />
                  View Details
                </a>
              </div>

              <div className="flex items-center gap-2 text-xs text-[#4d4d4d] font-medium pt-1">
                <div className="flex">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <svg
                      key={s}
                      className="w-3.5 h-3.5 text-amber-400 fill-current"
                      viewBox="0 0 20 20"
                      aria-hidden="true"
                    >
                      <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                    </svg>
                  ))}
                </div>
                <span>Trusted by thousands of customers</span>
              </div>
            </div>

            <div className="flex-1 min-h-[300px]" aria-hidden="true" />
          </div>
        </div>
      </div>

      {/* Banner Dot indicators (only if multiple banners) */}
      {banners.length > 1 && (
        <div className="relative z-20 flex items-center justify-center gap-2 py-3 sm:pb-2">
          {banners.map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setSlideIdx(i)}
              aria-label={`Go to slide ${i + 1}`}
              className={`rounded-full transition-all duration-500 ${
                slideIdx === i
                  ? "h-2 w-7 bg-[#0c5019]"
                  : "h-2 w-2 bg-[#0c5019]/30 hover:bg-[#0c5019]/60"
              }`}
            />
          ))}
        </div>
      )}
    </section>
  );
}
