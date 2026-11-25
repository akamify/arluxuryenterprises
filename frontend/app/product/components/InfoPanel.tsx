"use client";

import { useEffect, useMemo, useState } from "react";
import { FaStar, FaRegStar } from "react-icons/fa6";
import { returnPolicyText } from "../data/returnPolicy";
import {
  Check,
  Clock,
  Copy,
  ShoppingBag,
  ShieldCheck,
  Lock,
  Truck,
  ChevronDown,
  ArrowRight,
} from "lucide-react";

type Crumb = { label: string; href?: string };
type Highlight = { key: string; value: string };
type ProductOffer = {
  code: string;
  description?: string;
  discountType?: "PERCENTAGE" | "FIXED";
  discountValue?: number;
  minimumOrderAmount?: number;
  minimumQuantity?: number;
  maxDiscountAmount?: number;
  startsAt?: string | null;
  endsAt?: string | null;
  timer?: {
    enabled?: boolean;
    type?: "FIXED_WINDOW" | "ONE_TIME" | "LOOP";
    startAt?: string | null;
    endAt?: string | null;
    durationMinutes?: number;
  } | null;
};

type Props = {
  breadcrumbs: Crumb[];
  name: string;
  price: number;
  mrp: number;
  discount: string;
  rating: number;
  reviews: number;
  offers?: ProductOffer[];
  offersLoading?: boolean;
  highlights: Highlight[];
  description: string;
  onBuyNow?: (payload: { color: string; size: string }) => void;
};

// ─── Timer helpers (preserved exactly) ───────────────────────────────────────

const formatCountdown = (ms: number) => {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  if (days > 0) return `${days}d ${hours}h ${minutes}m`;
  if (hours > 0) return `${hours}h ${minutes}m ${seconds}s`;
  return `${minutes}m ${seconds}s`;
};

const getDurationTimerStart = (
  start: number,
  now: number,
  durationMs: number,
) => {
  if (!start || !durationMs || now >= start) return start;
  const timezoneDriftMs = Math.abs(new Date().getTimezoneOffset()) * 60 * 1000;
  const startsIn = start - now;
  if (
    timezoneDriftMs > 0 &&
    Math.abs(startsIn - timezoneDriftMs) <= 5 * 60 * 1000
  ) {
    const correctedStart = start - timezoneDriftMs;
    const correctedEnd = correctedStart + durationMs;
    if (now < correctedEnd) return correctedStart;
  }
  return start;
};

const getOfferCountdown = (
  offer: ProductOffer | undefined,
  now: number,
): { title: string; value: string } | null => {
  if (!offer?.timer?.enabled) return null;
  let start = offer.timer.startAt ? new Date(offer.timer.startAt).getTime() : 0;
  const couponEnd = offer.endsAt ? new Date(offer.endsAt).getTime() : 0;
  const timerEnd = offer.timer.endAt
    ? new Date(offer.timer.endAt).getTime()
    : 0;
  const hardEnd =
    [couponEnd, timerEnd].filter(Boolean).sort((a, b) => a - b)[0] || 0;

  if (hardEnd && now >= hardEnd) return null;

  if (offer.timer.type === "LOOP") {
    const durationMs =
      Math.max(1, Number(offer.timer.durationMinutes || 0)) * 60 * 1000;
    start = getDurationTimerStart(start, now, durationMs);
    if (start && now < start) {
      return { title: "Offer starts in", value: formatCountdown(start - now) };
    }
    const elapsed = Math.max(0, now - (start || now));
    const loopRemaining = durationMs - (elapsed % durationMs);
    const remaining = hardEnd
      ? Math.min(loopRemaining, hardEnd - now)
      : loopRemaining;
    return { title: "Live offer resets in", value: formatCountdown(remaining) };
  }

  if (offer.timer.type === "ONE_TIME") {
    const durationMs =
      Math.max(1, Number(offer.timer.durationMinutes || 0)) * 60 * 1000;
    start = getDurationTimerStart(start, now, durationMs);
    if (start && now < start) {
      return { title: "Offer starts in", value: formatCountdown(start - now) };
    }
    const end = (start || now) + durationMs;
    const remainingEnd = hardEnd ? Math.min(end, hardEnd) : end;
    if (now >= remainingEnd) return null;
    return {
      title: "Offer ends in",
      value: formatCountdown(remainingEnd - now),
    };
  }

  if (start && now < start) {
    return { title: "Offer starts in", value: formatCountdown(start - now) };
  }
  if (hardEnd) return { title: "Offer ends in", value: formatCountdown(hardEnd - now) };
  return null;
};

const getOfferRequirement = (offer: ProductOffer | undefined) => {
  if (!offer) return "";
  const minimumOrderAmount = Number(offer.minimumOrderAmount || 0);
  const minimumQuantity = Number(offer.minimumQuantity || 1);
  if (minimumOrderAmount > 0)
    return `Min Order ₹${minimumOrderAmount.toLocaleString("en-IN")}`;
  if (minimumQuantity > 1) return `Min Qty ${minimumQuantity}`;
  return "";
};

// ─── Sub-components ──────────────────────────────────────────────────────────

function OfferSkeleton() {
  return (
    <div className="rounded-2xl border border-[#00370c]/8 bg-white p-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <span className="h-8 w-24 animate-pulse rounded-lg bg-[#eeeee6]" />
          <span className="h-8 w-9 animate-pulse rounded-lg bg-[#eeeee6]" />
        </div>
        <span className="h-9 w-28 shrink-0 animate-pulse rounded-lg bg-[#eeeee6]" />
      </div>
    </div>
  );
}

function AccordionItem({
  heading,
  subheading,
  defaultOpen = false,
  children,
}: {
  heading: string;
  subheading?: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border-t border-[#00370c]/8 pt-4">
      <button
        type="button"
        className="w-full flex items-center justify-between text-left cursor-pointer group"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
      >
        <div>
          <h4 className="text-[15px] font-bold text-[#1a1c18] group-hover:text-[#00370c] transition-colors">
            {heading}
          </h4>
          {subheading && (
            <p className="text-xs text-[#717a6e] mt-0.5">{subheading}</p>
          )}
        </div>
        <ChevronDown
          size={18}
          className={`text-[#717a6e] transition-transform duration-300 flex-shrink-0 ${open ? "rotate-180" : "rotate-0"}`}
        />
      </button>
      {open && (
        <div className="mt-4 animate-pop">{children}</div>
      )}
    </div>
  );
}

// ─── Trust strip ─────────────────────────────────────────────────────────────
const TRUST_ITEMS = [
  { icon: ShieldCheck, label: "Authentic", sublabel: "Product" },
  { icon: Lock, label: "Secure", sublabel: "Payment" },
  { icon: Truck, label: "Fast", sublabel: "Delivery" },
] as const;

// ─── Main component ──────────────────────────────────────────────────────────

export default function InfoPanel({
  name,
  price,
  mrp,
  discount,
  rating,
  reviews,
  offers = [],
  offersLoading = false,
  highlights,
  description,
  onBuyNow,
}: Props) {
  const [now, setNow] = useState(() => Date.now());
  const [offerCopied, setOfferCopied] = useState(false);
  const [showHighlights, setShowHighlights] = useState(true);
  const [showDescription, setShowDescription] = useState(false);
  const [showPolicy, setShowPolicy] = useState(false);

  const policyLines = returnPolicyText
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
  const policyHeading = policyLines.shift() || "Returns, Exchange & Refund Policy";

  const liveOffer = useMemo(
    () => offers.find((offer) => offer.timer?.enabled),
    [offers],
  );
  const liveCountdown = useMemo(
    () => getOfferCountdown(liveOffer, now),
    [liveOffer, now],
  );

  const copyLiveOfferCode = async () => {
    const code = liveOffer?.code || "LIVEOFFER";
    try {
      await navigator.clipboard.writeText(code);
      setOfferCopied(true);
      window.setTimeout(() => setOfferCopied(false), 1600);
    } catch {
      setOfferCopied(false);
    }
  };

  const [hideStickyBar, setHideStickyBar] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return undefined;
    const footer = document.querySelector("footer");
    if (!footer) return undefined;

    const observer = new IntersectionObserver(
      ([entry]) => {
        setHideStickyBar(entry.isIntersecting);
      },
      { rootMargin: "0px 0px 40px 0px", threshold: 0.01 }
    );

    observer.observe(footer);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!liveOffer) return undefined;
    const interval = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(interval);
  }, [liveOffer]);

  // Quick info: pick most relevant highlights for the 2-col grid
  const quickInfoItems = useMemo(() => {
    const PRIORITY_KEYS = ["form", "net qty", "quantity", "weight", "size", "dosage", "expiry"];
    const sorted = [...highlights].sort((a, b) => {
      const aIdx = PRIORITY_KEYS.findIndex((k) =>
        a.key.toLowerCase().includes(k),
      );
      const bIdx = PRIORITY_KEYS.findIndex((k) =>
        b.key.toLowerCase().includes(k),
      );
      if (aIdx === -1 && bIdx === -1) return 0;
      if (aIdx === -1) return 1;
      if (bIdx === -1) return -1;
      return aIdx - bIdx;
    });
    return sorted.slice(0, 4);
  }, [highlights]);

  const hasDiscount = mrp > price && price > 0;

  return (
    <section
      className="flex flex-col gap-3.5 sm:gap-5 md:gap-6 rounded-2xl border border-[#00370c]/8 bg-white p-3.5 sm:p-5 md:p-6 shadow-sm"
      aria-label="Product purchase panel"
    >
      {/* ─── Rating pill ──────────────────────────────────── */}
      {rating > 0 && (
        <div className="hidden flex items-center gap-2 sm:block">
          <span className="inline-flex items-center gap-1.5 bg-[#EAF3E8] px-3 py-1 rounded-full">
            <FaStar className="text-[#0c5019]" size={12} />
            <span className="text-xs font-bold text-[#00370c]">
              {rating.toFixed(1)}
            </span>
          </span>
          <span className="text-sm font-medium text-[#717a6e]">
            ({reviews} {reviews === 1 ? "Review" : "Reviews"})
          </span>
        </div>
      )}

      {/* ─── Product name ─────────────────────────────────── */}
      <h1 className="font-serif text-xl sm:text-[26px] md:text-[30px] lg:text-[32px] font-semibold leading-tight tracking-tight text-[#1a1c18]">
        {name}
      </h1>

      {/* ─── Price block ──────────────────────────────────── */}
      <div className="rounded-xl bg-[#F6FAF4] border border-[#00370c]/8 p-3 sm:p-4">
        <div className="flex flex-wrap items-baseline gap-3 mb-1.5">
          <span className="text-[26px] md:text-[28px] font-black tracking-tight text-[#1a1c18]">
            ₹{price.toLocaleString("en-IN")}
          </span>
          {hasDiscount && (
            <span className="text-base font-medium text-[#717a6e] line-through">
              ₹{mrp.toLocaleString("en-IN")}
            </span>
          )}
          {discount && hasDiscount && (
            <span className="rounded-full bg-[#0c5019] px-3 py-0.5 text-xs font-black text-white">
              {discount}
            </span>
          )}
        </div>
        <p className="text-xs font-medium text-[#717a6e]">
          Inclusive of all taxes
        </p>
      </div>

      {/* ─── Quick info grid ──────────────────────────────── */}
      {quickInfoItems.length > 0 && (
        <div className="grid grid-cols-2 gap-3">
          {quickInfoItems.map((item, i) => (
            <div
              key={i}
              className="rounded-xl border border-[#00370c]/10 bg-white p-3 flex flex-col gap-0.5"
            >
              <span className="text-[10px] font-bold uppercase tracking-widest text-[#717a6e]">
                {item.key}
              </span>
              <span className="text-sm font-semibold text-[#00370c]">
                {item.value}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* ─── Offer skeleton ───────────────────────────────── */}
      {offersLoading && !offers.length ? <OfferSkeleton /> : null}

      {/* ─── Live Countdown Offer ─────────────────────────── */}
      {liveCountdown ? (
        <div className="rounded-2xl border border-[#00370c]/15 bg-gradient-to-r from-[#EAF3E8] via-white to-[#F6FAF4] p-4 shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="rounded-lg border border-[#0c5019]/20 bg-white px-3 py-1.5 text-xs md:text-sm font-black tracking-wider text-[#0c5019] shadow-xs">
                  {liveOffer?.code || "LIVEOFFER"}
                </span>
                <button
                  type="button"
                  onClick={copyLiveOfferCode}
                  className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-3 text-xs font-black transition active:scale-[0.97] ${
                    offerCopied
                      ? "border-[#0c5019]/20 bg-[#EAF3E8] text-[#00370c]"
                      : "border-[#c0c9bb] bg-white text-[#41493e] hover:border-[#0c5019]/30 hover:text-[#00370c] shadow-xs"
                  }`}
                >
                  {offerCopied ? (
                    <Check size={13} strokeWidth={2.8} />
                  ) : (
                    <Copy size={13} strokeWidth={2.8} />
                  )}
                  <span>{offerCopied ? "Copied" : "Copy"}</span>
                </button>
              </div>
              {liveOffer?.description && (
                <p className="mt-2 text-xs font-medium text-[#41493e] leading-relaxed">
                  {liveOffer.description}
                </p>
              )}
            </div>

            <div className="flex items-center gap-1.5 shrink-0 rounded-xl border border-[#0c5019]/20 bg-white px-3 py-2 text-center shadow-xs">
              <Clock size={13} className="text-[#0c5019] animate-pulse" />
              <span
                aria-live="polite"
                className="block min-w-[72px] text-xs md:text-sm font-black tabular-nums text-[#1a1c18]"
              >
                {liveCountdown.value}
              </span>
            </div>
          </div>
        </div>
      ) : null}

      {/* ─── Available offers list ────────────────────────── */}
      {offers.length > 0 && !liveCountdown ? (
        <div className="grid gap-2.5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-black uppercase tracking-wider text-[#1a1c18]">
              Available Offers
            </p>
            <span className="text-[11px] font-semibold text-[#717a6e]">
              {offers.length} offer{offers.length > 1 ? "s" : ""}
            </span>
          </div>
          <div className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-1 scrollbar-hide">
            {offers.map((offer) => {
              const discountLabel =
                offer.discountType === "PERCENTAGE"
                  ? `${offer.discountValue || 0}% OFF`
                  : `₹${Number(offer.discountValue || 0).toLocaleString("en-IN")} OFF`;
              const requirement = getOfferRequirement(offer);

              return (
                <article
                  key={offer.code}
                  className="min-w-full md:min-w-[280px] snap-start rounded-2xl border border-[#00370c]/8 bg-gradient-to-br from-[#F6FAF4] via-white to-[#F6FAF4] p-4 shadow-xs"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="text-sm font-black text-[#1a1c18]">
                        {discountLabel}
                      </h3>
                    </div>
                    <button
                      type="button"
                      className="shrink-0 rounded-lg border border-[#c0c9bb] bg-white px-3 py-1 text-xs font-bold text-[#41493e] transition hover:bg-[#00370c] hover:text-white hover:border-[#00370c] shadow-xs"
                      onClick={() => {
                        void navigator.clipboard?.writeText(offer.code);
                      }}
                    >
                      {offer.code}
                    </button>
                  </div>
                  <p className="mt-2 line-clamp-2 text-xs font-medium leading-relaxed text-[#41493e]">
                    {offer.description ||
                      `Use code ${offer.code} on this product${requirement ? ` with ${requirement.toLowerCase()}` : ""}.`}
                  </p>
                  {requirement ? (
                    <div className="mt-2.5 flex flex-wrap gap-2 text-[11px] font-bold text-[#717a6e]">
                      <span className="rounded-md bg-[#eeeee6] px-2 py-0.5">
                        {requirement}
                      </span>
                    </div>
                  ) : null}
                </article>
              );
            })}
          </div>
        </div>
      ) : null}

      {/* ─── Desktop Buy Now CTA ──────────────────────────── */}
      <button
        className="hidden md:flex h-[52px] w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#00370c] px-6 text-[15px] font-semibold text-white transition-all duration-300 hover:bg-[#0c5019] hover:shadow-[0_10px_20px_rgba(12,80,25,0.2)] hover:-translate-y-0.5 active:scale-[0.98] active:translate-y-0"
        onClick={() => onBuyNow?.({ color: "", size: "" })}
        type="button"
        aria-label="Buy Now"
      >
        <ShoppingBag size={17} />
        Buy Now
      </button>

      {/* ─── Trust strip ──────────────────────────────────── */}
      <div className="flex justify-between items-center py-4 border-t border-[#00370c]/8">
        {TRUST_ITEMS.map((item, i) => {
          const Icon = item.icon;
          return (
            <div key={i} className="contents">
              <div className="flex flex-col items-center gap-1.5 flex-1">
                <Icon size={20} className="text-[#0c5019]" strokeWidth={1.5} />
                <span className="text-[9px] font-bold uppercase tracking-widest text-[#717a6e] text-center leading-tight">
                  {item.label}
                  <br />
                  {item.sublabel}
                </span>
              </div>
              {i < TRUST_ITEMS.length - 1 && (
                <div className="w-px h-8 bg-[#00370c]/8 flex-shrink-0" />
              )}
            </div>
          );
        })}
      </div>

      {/* ─── Accordion: Highlights ────────────────────────── */}
      {highlights.length > 0 && (
        <AccordionItem
          heading="Key Highlights"
          subheading="Expiry, weight, dosage and ingredients"
          defaultOpen={true}
        >
          <div className="grid grid-cols-2 gap-3">
            {highlights.map((h, i) => (
              <div key={i} className="border-b border-[#00370c]/8 pb-3">
                <p className="text-[10px] font-bold uppercase tracking-widest text-[#717a6e]">
                  {h.key}
                </p>
                <p className="text-sm font-semibold mt-1 text-[#1a1c18]">
                  {h.value}
                </p>
              </div>
            ))}
          </div>
        </AccordionItem>
      )}

      {/* ─── Accordion: Description ───────────────────────── */}
      {description && (
        <AccordionItem
          heading="Description"
          subheading="Product overview and details"
        >
          <div
            className="prose max-w-none text-sm text-[#41493e] prose-ul:pl-4 prose-li:my-1 prose-li:marker:text-[#1a1c18] leading-relaxed"
            dangerouslySetInnerHTML={{ __html: description }}
          />
        </AccordionItem>
      )}

      {/* ─── Accordion: Policy ────────────────────────────── */}
      <AccordionItem
        heading={policyHeading}
        subheading="No returns, exchange or refunds"
      >
        <ul className="grid gap-2 text-sm list-disc list-inside text-[#41493e]">
          {policyLines.map((line, idx) => (
            <li key={idx}>{line}</li>
          ))}
        </ul>
      </AccordionItem>

      {/* ─── Mobile Sticky Purchase Bar ───────────────────── */}
      <nav
        className={`fixed bottom-0 left-0 right-0 z-40 md:hidden bg-[#FAF9F6]/95 backdrop-blur-md border-t border-[#00370c]/12 shadow-[0_-8px_30px_rgba(0,55,12,0.12)] px-4 sm:px-5 py-3 transition-all duration-300 ${
          hideStickyBar
            ? "translate-y-full opacity-0 pointer-events-none"
            : "translate-y-0 opacity-100"
        }`}
        style={{
          paddingBottom: "calc(12px + env(safe-area-inset-bottom))",
        }}
        aria-label="Purchase bar"
      >
        <div className="flex items-center justify-between gap-3 max-w-[500px] mx-auto">
          {/* Price & Savings */}
          <div className="flex flex-col min-w-0">
            <div className="flex items-baseline gap-1.5 flex-wrap">
              <span className="text-xl font-black text-[#00370c] leading-tight">
                ₹{price.toLocaleString("en-IN")}
              </span>
              {hasDiscount && (
                <span className="text-xs font-semibold text-[#717a6e] line-through">
                  ₹{mrp.toLocaleString("en-IN")}
                </span>
              )}
            </div>
            {discount && hasDiscount ? (
              <span className="text-[10px] font-extrabold text-[#0c5019] tracking-tight">
                Save {discount}
              </span>
            ) : (
              <span className="text-[10px] font-medium text-[#717a6e]">
                Free Delivery
              </span>
            )}
          </div>

          {/* Buy Now Button */}
          <button
            type="button"
            onClick={() => onBuyNow?.({ color: "", size: "" })}
            className="flex items-center justify-center gap-2 bg-[#00370c] text-white font-bold text-[14px] px-6 py-3 rounded-full shadow-[0_8px_22px_rgba(0,55,12,0.28)] active:scale-95 transition-all duration-200 hover:bg-[#0c5019]"
            aria-label="Buy Now"
          >
            <ShoppingBag size={16} className="text-white" />
            <span>Buy Now</span>
            <ArrowRight size={15} className="text-white/80" />
          </button>
        </div>
      </nav>

      <style jsx>{`
        .offer-scroll {
          scrollbar-width: none;
          -ms-overflow-style: none;
        }
        .offer-scroll::-webkit-scrollbar {
          display: none;
          width: 0;
          height: 0;
        }
      `}</style>
    </section>
  );
}
