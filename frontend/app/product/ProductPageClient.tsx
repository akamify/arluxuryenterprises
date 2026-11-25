"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Minus, Plus, X, ShoppingBag } from "lucide-react";
import Gallery from "./components/Gallery";
import InfoPanel from "./components/InfoPanel";
import ScienceOfCalm from "./components/ScienceOfCalm";
import RitualGuidance from "./components/RitualGuidance";
import ProductPageLoader from "./components/ProductPageLoader";
import ProductLandscapeVideo from "./components/ProductLandscapeVideo";
import Reviews from "./components/Reviews";
import { getUserEmail } from "../utils/auth";
import { uploadReviewImage } from "../utils/cloudinaryUpload";
import { useProductQuery } from "./hooks/useProductQuery";
import { useStickyColumns } from "./hooks/useStickyColumns";
import { useProductPageData } from "./hooks/useProductPageData";
import { useProductViewModel } from "./hooks/useProductViewModel";
import { defaultProductDetailContent, fetchPublicSettings, type ProductDetailContent } from "../utils/public-settings";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { trackViewContent } from "../utils/metaPixel";

const API_BASE = "/api/user";

type ProductCrumb = { href?: string; label: string };

type ReviewApi = {
  id?: string;
  _id?: string;
  user_name?: string;
  userName?: string;
  review_rate?: number | string;
  rating?: number | string;
  createdAt?: string;
  review_text?: string;
  text?: string;
  review?: string;
  review_image?: string;
  images?: string[];
  helpfulCount?: number;
  helpfulByCurrentUser?: boolean;
};

type ActionToast = {
  id: number;
  message: string;
  tone: "success" | "info" | "error";
};

export default function ProductPageClient() {
  const { productId, colorParam, sizeParam } = useProductQuery();
  const { leftRef, rightRef } = useStickyColumns();
  const [selectedColor, setSelectedColor] = useState<string | null>(null);
  const [selectedSize, setSelectedSize] = useState<string | null>(null);
  const [quantityModalOpen, setQuantityModalOpen] = useState(false);
  const [buyNowQuantity, setBuyNowQuantity] = useState(1);
  const [actionToast, setActionToast] = useState<ActionToast | null>(null);
  const [productDetailContent, setProductDetailContent] = useState<ProductDetailContent>(defaultProductDetailContent);
  const toastTimerRef = useRef<number | null>(null);
  const viewedProductRef = useRef<string | number | null>(null);

  const {
    product,
    similarProducts,
    reviews,
    cartItems,
    productPromos,
    promosLoading,
    loading,
    setReviews,
  } = useProductPageData({
    productId,
    colorParam,
    sizeParam,
    setSelectedColor,
    setSelectedSize,
  });

  const {
    breadcrumbs,
    displayImages,
    displayVideo,
    displayPrice,
    displayMrp,
    reviewCount,
    avgRating,
  } = useProductViewModel({
    product,
    similarProducts,
    reviews,
    selectedColor,
    selectedSize,
    setSelectedSize,
    cartItems,
  });

  const showActionToast = useCallback(
    (message: string, tone: ActionToast["tone"] = "success") => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
      setActionToast({ id: Date.now(), message, tone });
      toastTimerRef.current = window.setTimeout(() => {
        setActionToast(null);
        toastTimerRef.current = null;
      }, 2400);
    },
    [],
  );

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  useEffect(() => {
    let mounted = true;
    fetchPublicSettings()
      .then((settings) => {
        if (mounted) setProductDetailContent(settings.productDetailContent || defaultProductDetailContent);
      })
      .catch(() => {
        if (mounted) setProductDetailContent(defaultProductDetailContent);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const maxQuantity = Math.max(1, Number(product?.quantity || 1));

  useEffect(() => {
    if (!product?.product_id || viewedProductRef.current === product.product_id) return;
    viewedProductRef.current = product.product_id;
    trackViewContent({
      productId: product.product_id,
      name: product.name,
      value: displayPrice,
      currency: "INR",
    });
  }, [displayPrice, product?.name, product?.product_id]);

  useEffect(() => {
    if (!quantityModalOpen) return undefined;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setQuantityModalOpen(false);
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", closeOnEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", closeOnEscape);
    };
  }, [quantityModalOpen]);

  const saveBuyNowItem = (color: string, size: string, quantity: number) => {
    if (!product?.product_id) return;
    const payload = {
      product_id: product.product_id,
      title: product.name,
      qty: quantity,
      price: displayPrice,
      mrp: displayMrp,
      image: displayImages?.[0] || "",
      color,
      size,
    };
    localStorage.setItem("buy_now_item", JSON.stringify(payload));
  };

  const openBuyNowQuantityModal = () => {
    setBuyNowQuantity((value) => Math.min(Math.max(1, value), maxQuantity));
    setQuantityModalOpen(true);
  };

  const confirmBuyNow = (color: string, size: string) => {
    const quantity = Math.min(Math.max(1, buyNowQuantity), maxQuantity);
    saveBuyNowItem(color, size, quantity);
    setQuantityModalOpen(false);
    showActionToast("Opening secure checkout.", "info");
    window.location.href = "/checkout";
  };

  const getHelpfulVoterKey = () => {
    const email = getUserEmail();
    if (email) return `email:${email}`;

    const storageKey = "review_helpful_voter";
    const existing = localStorage.getItem(storageKey);
    if (existing) return existing;

    const generated = `anon:${crypto.randomUUID()}`;
    localStorage.setItem(storageKey, generated);
    return generated;
  };

  return (
    <main
      className="product-page-root relative pb-4 md:pb-0"
      style={{ background: "var(--bg-warm, #fafaf2)" }}
    >
      {/* ─── Toast notification ─── */}
      {actionToast ? (
        <div
          key={actionToast.id}
          className={`product-action-toast product-action-toast-${actionToast.tone}`}
          role="status"
          aria-live="polite"
        >
          <span className="product-action-toast-dot" />
          <span className="min-w-0 truncate">{actionToast.message}</span>
        </div>
      ) : null}

      {/* ─── Quantity modal ─── */}
      {quantityModalOpen && product ? (
        <div
          className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center bg-slate-950/40 px-4 pb-0 sm:py-6 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="buy-now-quantity-title"
          onClick={() => setQuantityModalOpen(false)}
        >
          <div
            className="w-full max-w-sm rounded-t-3xl sm:rounded-2xl border border-[#00370c]/10 bg-white p-6 shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            {/* Handle bar on mobile */}
            <div className="w-10 h-1 bg-[#c0c9bb] rounded-full mx-auto mb-5 sm:hidden" />

            <div className="flex items-start justify-between gap-4 mb-5">
              <div>
                <p className="text-[10px] font-black uppercase tracking-[0.14em] text-[#0c5019]">
                  Buy now
                </p>
                <h2
                  id="buy-now-quantity-title"
                  className="mt-1 text-xl font-black text-[#1a1c18]"
                >
                  Choose quantity
                </h2>
                <p className="mt-1 line-clamp-2 text-sm text-[#717a6e]">
                  {product.name}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setQuantityModalOpen(false)}
                className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-[#717a6e] transition hover:bg-[#eeeee6] hover:text-[#1a1c18]"
                aria-label="Close quantity dialog"
              >
                <X size={19} />
              </button>
            </div>

            {/* Product thumbnail + name */}
            {displayImages[0] && (
              <div className="flex items-center gap-3 mb-5 p-3 rounded-xl bg-[#F6FAF4] border border-[#00370c]/8">
                <div className="w-14 h-14 rounded-lg bg-white flex-shrink-0 flex items-center justify-center border border-[#00370c]/8 overflow-hidden">
                  <img
                    src={displayImages[0]}
                    alt={product.name}
                    className="w-full h-full object-contain p-1.5"
                  />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#1a1c18] line-clamp-1">
                    {product.name}
                  </p>
                  <p className="text-xs text-[#717a6e] mt-0.5">
                    ₹{displayPrice.toLocaleString("en-IN")} / unit
                  </p>
                </div>
              </div>
            )}

            {/* Quantity control */}
            <div className="flex items-center justify-between rounded-xl border border-[#c0c9bb]/50 bg-[#F6FAF4] p-3 mb-2">
              <span className="text-sm font-bold text-[#41493e]">Quantity</span>
              <div className="flex h-11 items-center rounded-lg border border-[#c0c9bb]/50 bg-white overflow-hidden">
                <button
                  type="button"
                  onClick={() =>
                    setBuyNowQuantity((value) => Math.max(1, value - 1))
                  }
                  className="grid h-full w-11 place-items-center text-[#41493e] transition hover:bg-[#eeeee6] active:bg-[#dadad3]"
                  aria-label="Decrease quantity"
                >
                  <Minus size={16} />
                </button>
                <input
                  type="number"
                  min={1}
                  max={maxQuantity}
                  value={buyNowQuantity}
                  onChange={(event) => {
                    const next = Number(event.target.value);
                    if (!Number.isFinite(next)) return;
                    setBuyNowQuantity(
                      Math.min(Math.max(1, next), maxQuantity),
                    );
                  }}
                  className="h-full w-14 border-x border-[#c0c9bb]/50 bg-white text-center text-base font-black text-[#1a1c18] outline-none"
                  aria-label="Buy now quantity"
                />
                <button
                  type="button"
                  onClick={() =>
                    setBuyNowQuantity((value) => Math.min(maxQuantity, value + 1))
                  }
                  className="grid h-full w-11 place-items-center text-[#41493e] transition hover:bg-[#eeeee6] active:bg-[#dadad3]"
                  aria-label="Increase quantity"
                >
                  <Plus size={16} />
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between mb-5 px-1">
              <p className="text-xs font-medium text-[#717a6e]">
                Available: {maxQuantity}
              </p>
              {buyNowQuantity > 1 && (
                <p className="text-xs font-bold text-[#00370c]">
                  Total: ₹
                  {(displayPrice * buyNowQuantity).toLocaleString("en-IN")}
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={() => confirmBuyNow("", "")}
              className="flex h-[52px] w-full items-center justify-center gap-2 rounded-full bg-[#00370c] text-sm font-semibold text-white transition hover:bg-[#0c5019] hover:shadow-[0_8px_20px_rgba(12,80,25,0.25)] active:scale-[0.98]"
            >
              <ShoppingBag size={17} />
              Continue to Checkout
            </button>
          </div>
        </div>
      ) : null}

      {/* ─── Page content ─── */}
      {loading ? (
        <ProductPageLoader />
      ) : (
        <>
          {/* Max-width container matching Stitch 1280px container */}
          <div className="max-w-[1280px] mx-auto px-3 md:px-16">
            {/* Breadcrumb */}
            <nav
              className="flex items-center gap-1 py-2 md:py-6 text-xs sm:text-sm text-[#717a6e] flex-wrap"
              aria-label="Breadcrumb"
            >
              {(breadcrumbs as ProductCrumb[]).map((c, i) => (
                <span key={i} className="flex items-center gap-1">
                  {c.href ? (
                    <Link
                      href={c.href}
                      className="hover:text-[#00370c] transition-colors font-medium"
                    >
                      {c.label}
                    </Link>
                  ) : (
                    <span className="font-semibold text-[#00370c]">
                      {c.label}
                    </span>
                  )}
                  {i < breadcrumbs.length - 1 && (
                    <ChevronRight size={13} className="text-[#c0c9bb] flex-shrink-0" />
                  )}
                </span>
              ))}
            </nav>

            {/* ─── Hero: Gallery + Panel ─── */}
            <section
              id="product"
              className="scroll-mt-24 grid grid-cols-1 md:grid-cols-12 gap-4 md:gap-6 items-start mb-6 md:mb-24"
              aria-label="Product detail"
            >
              {/* Gallery — 7 cols on desktop (~58%) */}
              <div
                ref={leftRef}
                className="md:col-span-7 md:sticky md:top-30"
              >
                {product && (
                  <Gallery
                    title={product.name}
                    images={displayImages}
                    rating={avgRating || 0}
                    reviews={reviewCount}
                    highlights={product.key_highlights || []}
                    selectedColor={selectedColor}
                    selectedSize={selectedSize}
                  />
                )}
              </div>

              {/* InfoPanel — 5 cols on desktop (~42%) */}
              <div
                ref={rightRef}
                className="md:col-span-5 md:sticky md:top-24 px-0"
              >
                {product && (
                  <InfoPanel
                    breadcrumbs={breadcrumbs as ProductCrumb[]}
                    name={product.name}
                    price={displayPrice}
                    mrp={displayMrp}
                    discount={
                      product.discount ||
                      (displayMrp &&
                        displayPrice &&
                        displayMrp > displayPrice
                        ? `${Math.round(
                          ((displayMrp - displayPrice) / displayMrp) * 100,
                        )}% OFF`
                        : "")
                    }
                    rating={avgRating || 0}
                    reviews={reviewCount}
                    offers={productPromos}
                    offersLoading={promosLoading}
                    highlights={product.key_highlights || []}
                    description={product.description || ""}
                    onBuyNow={async () => {
                      openBuyNowQuantityModal();
                    }}
                  />
                )}
              </div>
            </section>
          </div>

          {/* ─── The Science of Calm (Bento Grid) ─── */}
          <ScienceOfCalm content={productDetailContent.science} />

          {/* ─── Ritual Guidance ─── */}
          <RitualGuidance content={productDetailContent.ritual} />

          {/* ─── Product Video (full-bleed max-width container) ─── */}
          {displayVideo && (
            <div className="max-w-[1280px] mx-auto px-3 md:px-16 py-4 md:py-14">
              <ProductLandscapeVideo src={displayVideo} />
            </div>
          )}

          {/* ─── Reviews ─── */}
          <div
            id="reviews"
            className="scroll-mt-24 max-w-[1280px] mx-auto px-5 md:px-16"
          >
            <Reviews
              title="Reviews"
              reviews={(reviews as ReviewApi[]).map((r) => ({
                id: String(r.id || r._id || ""),
                user: r.user_name || r.userName || "User",
                rating: Number(r.review_rate ?? r.rating ?? 5),
                date: r.createdAt
                  ? new Date(r.createdAt).toDateString()
                  : "",
                text: r.review_text || r.text || r.review || "",
                images: r.review_image
                  ? [r.review_image]
                  : r.images || [],
                helpfulCount: Number(r.helpfulCount || 0),
                helpfulByCurrentUser: Boolean(r.helpfulByCurrentUser),
              }))}
              onHelpful={async (review) => {
                if (!review.id) {
                  return { ok: false, helpful: false, helpfulCount: Number(review.helpfulCount || 0), message: "Missing review id." };
                }

                try {
                  const res = await fetch(`${API_BASE}/reviews/${encodeURIComponent(review.id)}/helpful`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ voterKey: getHelpfulVoterKey() }),
                  });
                  const data = await res.json();
                  if (!res.ok) {
                    return {
                      ok: false,
                      helpful: Boolean(review.helpfulByCurrentUser),
                      helpfulCount: Number(review.helpfulCount || 0),
                      message: data?.message || "Helpful update failed.",
                    };
                  }
                  return {
                    ok: true,
                    helpful: Boolean(data.helpful),
                    helpfulCount: Number(data.helpfulCount || 0),
                  };
                } catch (error) {
                  return {
                    ok: false,
                    helpful: Boolean(review.helpfulByCurrentUser),
                    helpfulCount: Number(review.helpfulCount || 0),
                    message: error instanceof Error ? error.message : "Helpful update failed.",
                  };
                }
              }}
              onSubmit={async ({ rating, text, images }) => {
                if (!product?.product_id) {
                  return { ok: false, message: "Missing product id." };
                }

                let reviewImageUrl = "";
                if (images?.[0]) {
                  const uploaded = await uploadReviewImage(images[0]);
                  reviewImageUrl = uploaded.url;
                }
                const payload: Record<string, string> = {
                  product_id: String(product.product_id),
                  review_rate: String(rating),
                  review_text: text,
                };
                const email = getUserEmail();
                if (email) payload.user_email = email;
                if (reviewImageUrl) payload.reviewImageUrl = reviewImageUrl;

                try {
                  const res = await fetch(`${API_BASE}/product-reviews`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(payload),
                  });

                  const data = await res.json();

                  if (!res.ok) {
                    return {
                      ok: false,
                      message: data?.message || "Submit failed.",
                    };
                  }

                  if (data?.review) setReviews((prev) => [data.review, ...prev]);

                  return { ok: true };
                } catch (error) {
                  return {
                    ok: false,
                    message:
                      error instanceof Error
                        ? error.message
                        : "Submit failed.",
                  };
                }
              }}
            />
          </div>
        </>
      )}

      <style jsx>{`
        .product-action-toast {
          position: fixed;
          left: 50%;
          top: max(92px, calc(env(safe-area-inset-top) + 76px));
          z-index: 95;
          display: inline-flex;
          max-width: min(92vw, 420px);
          transform: translateX(-50%);
          align-items: center;
          gap: 10px;
          border-radius: 999px;
          border: 1px solid rgba(0, 55, 12, 0.1);
          background: rgba(255, 255, 255, 0.97);
          padding: 10px 16px;
          font-size: 13px;
          font-weight: 800;
          color: #1a1c18;
          box-shadow: 0 18px 48px rgba(0, 55, 12, 0.12);
          backdrop-filter: blur(10px);
          animation: productToastIn 240ms cubic-bezier(0.22, 1, 0.36, 1);
        }

        .product-action-toast-dot {
          width: 9px;
          height: 9px;
          flex: 0 0 auto;
          border-radius: 999px;
          background: #0c5019;
          box-shadow: 0 0 0 5px rgba(12, 80, 25, 0.12);
        }

        .product-action-toast-info .product-action-toast-dot {
          background: #00370c;
          box-shadow: 0 0 0 5px rgba(0, 55, 12, 0.1);
        }

        .product-action-toast-error .product-action-toast-dot {
          background: #dc2626;
          box-shadow: 0 0 0 5px rgba(220, 38, 38, 0.12);
        }

        @keyframes productToastIn {
          from {
            transform: translateX(-50%) translateY(-10px) scale(0.96);
            opacity: 0;
          }
          to {
            transform: translateX(-50%) translateY(0) scale(1);
            opacity: 1;
          }
        }

        @media (max-width: 767px) {
          .product-action-toast {
            top: max(76px, calc(env(safe-area-inset-top) + 64px));
            max-width: calc(100vw - 28px);
          }
        }

        @media (min-width: 768px) {
          .product-page-root {
            padding-bottom: 0 !important;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .product-action-toast {
            animation: none;
          }
        }
      `}</style>
    </main>
  );
}
