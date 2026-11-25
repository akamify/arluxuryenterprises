"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { cachedFetch } from "../../utils/cachedFetch";
import { optimizeCloudinaryUrl } from "../../utils/mediaUrl";

type Slide = { desktopSrc: string; mobileSrc: string; alt: string; href: string; title?: string; subtitle?: string };
type PublicBanner = {
  imageUrl?: string;
  mobileImageUrl?: string;
  title?: string;
  subtitle?: string;
  targetUrl?: string;
};
type ReadyBanner = PublicBanner & { imageUrl: string; targetUrl: string };

const placeholders: Slide[] = [
  { desktopSrc: "", mobileSrc: "", alt: "placeholder-1", href: "#" },
  { desktopSrc: "", mobileSrc: "", alt: "placeholder-2", href: "#" },
  { desktopSrc: "", mobileSrc: "", alt: "placeholder-3", href: "#" },
];

export default function BannerCarousel() {
  const [mounted, setMounted] = useState(false);
  const [slides, setSlides] = useState<Slide[]>([]);
  const [loading, setLoading] = useState(true);
  const [index, setIndex] = useState(0);
  const [transition, setTransition] = useState(false);
  const [hovering, setHovering] = useState(false);

  const wheelLockRef = useRef(false);
  const dragStartXRef = useRef<number | null>(null);
  const dragMovedRef = useRef(false);

  const visible = 1;

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted) return;

    const load = async () => {
      try {
        const res = await cachedFetch(
          "/api/admin/banners/public",
          undefined,
          600000,
          true
        );

        if (!res.ok) throw new Error("fail");

        const data = (await res.json()) as { banners?: PublicBanner[] };

        const banners = (data?.banners || [])
          .filter((b): b is ReadyBanner => Boolean(b.imageUrl && b.targetUrl))
          .slice(0, 10)
          .map((b, i) => ({
            desktopSrc: b.imageUrl,
            mobileSrc: b.mobileImageUrl || b.imageUrl,
            alt: b.title || `Banner ${i + 1}`,
            href: b.targetUrl,
            title: b.title?.trim() ? b.title : undefined,
            subtitle: b.subtitle?.trim() ? b.subtitle : undefined,
          }));

        if (banners.length) {
          setSlides(banners);
        }
      } catch {
        /* ignore */
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [mounted]);

  const baseSlides = slides.length ? slides : placeholders;
  const cloneCount = Math.min(visible, baseSlides.length);
  const showControls = baseSlides.length > 1;

  const trackSlides = useMemo(() => {
    if (!baseSlides.length) return [];

    const beforeClones = baseSlides.slice(-cloneCount);
    const afterClones = baseSlides.slice(0, cloneCount);

    return [...beforeClones, ...baseSlides, ...afterClones];
  }, [baseSlides, cloneCount]);

  useEffect(() => {
    if (!mounted || !baseSlides.length) return;

    setTransition(false);
    setIndex(cloneCount);

    const raf = requestAnimationFrame(() => {
      requestAnimationFrame(() => setTransition(true));
    });

    return () => cancelAnimationFrame(raf);
  }, [mounted, baseSlides.length, cloneCount]);

  useEffect(() => {
    if (!mounted) return;
    baseSlides.forEach((slide) => {
      [slide.desktopSrc, slide.mobileSrc].filter(Boolean).forEach((src) => {
        const image = new Image();
        image.decoding = "async";
        image.src = optimizeCloudinaryUrl(src, { width: src === slide.mobileSrc ? 800 : 1440 });
      });
    });
  }, [baseSlides, mounted]);

  const step = (dir: 1 | -1) => {
    if (!baseSlides.length) return;
    setTransition(true);
    setIndex((prev) => prev + dir);
  };

  useEffect(() => {
    if (!mounted || !baseSlides.length) return;
    if (hovering) return;

    const id = setInterval(() => {
      setTransition(true);
      setIndex((prev) => prev + 1);
    }, 4500); // Thoda time badha diya 4.5s taaki modern feel aaye

    return () => clearInterval(id);
  }, [mounted, baseSlides.length, hovering]);

  const handleTransitionEnd = (e: React.TransitionEvent<HTMLDivElement>) => {
    if (e.propertyName !== "transform") return;
    if (!baseSlides.length) return;

    const firstRealIndex = cloneCount;
    const lastRealIndex = cloneCount + baseSlides.length - 1;
    const afterCloneStart = cloneCount + baseSlides.length;

    if (index >= afterCloneStart) {
      setTransition(false);
      setIndex(firstRealIndex);

      requestAnimationFrame(() => {
        requestAnimationFrame(() => setTransition(true));
      });
      return;
    }

    if (index < firstRealIndex) {
      setTransition(false);
      setIndex(lastRealIndex);

      requestAnimationFrame(() => {
        requestAnimationFrame(() => setTransition(true));
      });
    }
  };

  const translate = `translateX(-${index * 100}%)`;
  const width = `100%`;

  const activeDot = baseSlides.length
    ? (((index - cloneCount) % baseSlides.length) + baseSlides.length) %
    baseSlides.length
    : 0;

  const onDot = (i: number) => {
    setTransition(true);
    setIndex(cloneCount + i);
  };

  const onWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (Math.abs(e.deltaX) < 10 && Math.abs(e.deltaY) < 10) return;
    if (wheelLockRef.current) return;

    wheelLockRef.current = true;

    const dir = e.deltaY > 0 || e.deltaX > 0 ? 1 : -1;
    step(dir);

    setTimeout(() => {
      wheelLockRef.current = false;
    }, 350);
  };

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;

    dragStartXRef.current = e.clientX;
    dragMovedRef.current = false;
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragStartXRef.current === null) return;

    const delta = e.clientX - dragStartXRef.current;
    if (Math.abs(delta) > 12) dragMovedRef.current = true;
  };

  const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const startX = dragStartXRef.current;

    if (startX === null) return;

    const delta = e.clientX - startX;
    dragStartXRef.current = null;

    if (Math.abs(delta) < 40) return;

    step(delta < 0 ? 1 : -1);
  };

  const onPointerCancel = () => {
    dragStartXRef.current = null;
  };

  const isLoading = !mounted || loading;

  if (isLoading) {
    return (
      <div className="mx-auto w-full select-none" aria-busy="true" aria-live="polite">
        <div className="group relative aspect-[16/9] overflow-hidden bg-slate-100 sm:aspect-[1600/560]">
          <div className="h-full w-full animate-pulse bg-[linear-gradient(90deg,#e5e7eb_0%,#f3f4f6_50%,#e5e7eb_100%)]" />
          {/* <div className="absolute inset-0 bg-gradient-to-r from-slate-950/10 via-slate-950/0 to-transparent" /> */}

          <div className="absolute inset-x-0 bottom-0 p-5 sm:p-7 md:bottom-10 md:left-8 md:right-auto md:max-w-[30rem] md:p-0">
            <div className="max-w-[20rem] sm:max-w-[24rem]">
              <div className="h-3 w-24 animate-pulse rounded-full bg-white/50" />
              <div className="mt-3 h-4 w-2/3 animate-pulse rounded-md bg-white/35" />
              <div className="mt-3 h-7 w-3/4 animate-pulse rounded-lg bg-white/55 sm:h-10" />
            </div>
          </div>
        </div>

        <div className="flex items-center justify-center gap-2 py-3 sm:py-4">
          <div className="h-2.5 w-8 animate-pulse rounded-full bg-slate-300" />
          <div className="h-2.5 w-2.5 animate-pulse rounded-full bg-slate-200" />
          <div className="h-2.5 w-2.5 animate-pulse rounded-full bg-slate-200" />
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full select-none">
      <div
        className="group relative aspect-[16/9] overflow-hidden bg-slate-100 sm:aspect-[1600/560]"
        onMouseEnter={() => setHovering(true)}
        onMouseLeave={() => setHovering(false)}
        onWheel={onWheel}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerCancel}
        style={{ touchAction: "pan-y" }}
      >
        {/* Banner Track */}
        <div
          className={`flex h-full w-full ${transition
            ? "transition-transform duration-700 ease-[cubic-bezier(0.25,1,0.5,1)]"
            : ""
            }`}
          style={{ transform: translate }}
          onTransitionEnd={handleTransitionEnd}
        >
          {trackSlides.map((slide, i) => (
            <div
              key={`${slide?.desktopSrc || slide.alt}-${i}`}
              className="relative shrink-0 h-full cursor-pointer overflow-hidden"
              style={{ width }}
              onClick={() => {
                if (dragMovedRef.current) {
                  dragMovedRef.current = false;
                  return;
                }
                if (slide?.href) window.open(slide.href, "_self");
              }}
            >
              <div className="h-full w-full overflow-hidden">
                {slide?.desktopSrc ? (
                  <picture>
                    {slide.mobileSrc && slide.mobileSrc !== slide.desktopSrc && (
                      <source
                        media="(max-width: 767px)"
                        srcSet={optimizeCloudinaryUrl(slide.mobileSrc, { width: 800 })}
                      />
                    )}
                    <img
                      src={optimizeCloudinaryUrl(slide.desktopSrc, { width: 1440 })}
                      alt={slide.alt}
                      width={1600}
                      height={560}
                      className="block h-full w-full object-cover transition-transform duration-[1.5s] ease-out group-hover:scale-[1.02]"
                      loading="eager"
                      fetchPriority={i === cloneCount ? "high" : "auto"}
                      decoding="async"
                      draggable={false}
                    />
                  </picture>
                ) : (
                  <div className="w-full h-full bg-slate-200 animate-pulse" aria-hidden />
                )}
              </div>

              {(slide.title?.trim() || slide.subtitle?.trim()) && (
                <div className="absolute inset-0 pointer-events-none">
                  <div className="absolute inset-0 bg-gradient-to-r from-slate-950/50 via-slate-950/15 to-transparent md:from-slate-950/35 md:via-slate-950/5" />
                  <div className="absolute inset-x-0 bottom-0 p-5 sm:p-7 md:bottom-10 md:left-8 md:right-auto md:max-w-[30rem] md:p-0">
                    <div className="pointer-events-auto max-w-[20rem] sm:max-w-[24rem]">
                      <h2 className="text-xl font-semibold tracking-[-0.04em] text-white sm:text-3xl md:text-4xl md:leading-[1.05]">
                        {(slide.title || slide.subtitle || "").trim()}
                      </h2>
                      {slide.subtitle?.trim() && slide.title?.trim() && (
                        <p className="mt-2 max-w-[18rem] text-sm leading-5 text-slate-100/90 sm:text-base md:max-w-[22rem]">
                          {slide.subtitle.trim()}
                        </p>
                      )}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (slide.href) window.open(slide.href, "_self");
                        }}
                        className="mt-4 inline-flex items-center gap-2 rounded-full bg-white/90 px-4 py-2 text-sm font-medium text-slate-900 shadow-[0_14px_28px_rgba(15,23,42,0.14)] ring-1 ring-white/70 transition-colors duration-200 hover:bg-white"
                        aria-label={`Shop now: ${slide.title || slide.subtitle || "Banner"}`}
                      >
                        Shop Now
                        <span aria-hidden="true">→</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>

        {showControls && (
          <div className="absolute inset-x-0 bottom-0 z-10 h-20 bg-gradient-to-t from-slate-950/20 via-slate-950/0 to-transparent pointer-events-none" />
        )}

      </div>

      {showControls && (
        <div className="flex items-center justify-center gap-2 py-3 sm:py-4">
          {baseSlides.map((_, i) => (
            <button
              key={i}
              onClick={(e) => {
                e.stopPropagation();
                onDot(i);
              }}
              aria-label={`Go to slide ${i + 1}`}
              className={`rounded-full transition-all duration-500 ease-in-out ${activeDot === i
                ? "h-2.5 w-8 bg-slate-900 shadow-sm"
                : "h-2.5 w-2.5 bg-slate-300 hover:bg-slate-500"
                }`}
            />
          ))}
        </div>
      )}
    </div>
  );
}
