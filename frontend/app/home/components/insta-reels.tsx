"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { RefObject } from "react";
import { IoIosClose } from "react-icons/io";
import { IoChevronBack, IoChevronForward } from "react-icons/io5";
import { FaPlay, FaQuoteLeft } from "react-icons/fa6";
import { defaultPublicSettings } from "../../utils/public-settings";
import { getCloudinaryVideoPoster } from "../../utils/mediaUrl";
import ReelPreviewVideo from "./insta-reels/ReelPreviewVideo";
import ReelsStyles from "./insta-reels/ReelsStyles";
import {
  canRetry,
  getRetryDelay,
  loadReelSources,
  MOCK_REELS,
  seedCachedReels,
  trimText,
} from "./insta-reels/reels-data";
import type { Reel } from "./insta-reels/reels-types";

function LoadingReels() {
  return (
    <div className="reels-marquee-wrap">
      <div className="reels-marquee-track">
        {Array.from({ length: 6 }).map((_, item) => (
          <div key={item} className="reel-card reel-card-skeleton">
            <div className="absolute inset-x-4 bottom-4">
              <div className="mb-2 h-3 w-20 animate-pulse rounded-md bg-white/30" />
              <div className="mb-1.5 h-4 w-full animate-pulse rounded-md bg-white/20" />
              <div className="h-4 w-3/4 animate-pulse rounded-md bg-white/20" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function ReelCard({
  reel,
  originalIndex,
  onOpen,
}: {
  reel: Reel;
  originalIndex: number;
  onOpen: (index: number) => void;
}) {
  return (
    <button
      type="button"
      className="reel-card group"
      onClick={() => onOpen(originalIndex >= 0 ? originalIndex : 0)}
      aria-label={`Open ${reel.title}`}
    >
      <ReelPreviewVideo reel={reel} />
      <div className="reel-card-gradient" />

      <div className="absolute inset-0 grid place-items-center bg-black/20 opacity-0 backdrop-blur-[2px] transition-opacity duration-300 group-hover:opacity-100">
        <div className="flex h-12 w-12 scale-90 items-center justify-center rounded-full bg-white/90 text-gray-900 shadow-xl transition-transform duration-300 group-hover:scale-100">
          <FaPlay size={16} className="ml-0.5" />
        </div>
      </div>

      <div className="absolute bottom-4 left-4 right-4 z-10 flex flex-col gap-2 text-left text-white">
        <div className="flex items-start gap-1.5">
          <FaQuoteLeft className="mt-0.5 shrink-0 text-xs text-white/70" />
          <p className="reel-desc-clamp text-xs font-medium italic leading-relaxed text-white/95">
            &quot;{trimText(reel.description, 60)}&quot;
          </p>
        </div>

        <div className="flex items-center justify-between border-t border-white/20 pt-2">
          <div>
            <p className="reel-title-clamp text-xs font-bold tracking-wide">{reel.title}</p>
            {reel.designation ? (
              <p className="reel-title-clamp mt-0.5 text-[10px] font-medium uppercase tracking-wider text-white/70">
                {reel.designation}
              </p>
            ) : null}
          </div>
        </div>
      </div>
    </button>
  );
}

function ReelsTrack({
  reels,
  marqueeItems,
  onOpen,
}: {
  reels: Reel[];
  marqueeItems: Reel[];
  onOpen: (index: number) => void;
}) {
  return (
    <div className="reels-marquee-wrap relative">
      <div className="pointer-events-none absolute bottom-0 left-0 top-0 z-10 w-12 bg-gradient-to-r from-white to-transparent md:w-24" />
      <div className="pointer-events-none absolute bottom-0 right-0 top-0 z-10 w-12 bg-gradient-to-l from-white to-transparent md:w-24" />

      <div className="reels-marquee-track">
        {marqueeItems.map((reel, index) => (
          <ReelCard
            key={`${reel.id}-${index}`}
            reel={reel}
            originalIndex={reels.findIndex((item) => item.id === reel.id)}
            onOpen={onOpen}
          />
        ))}
      </div>
    </div>
  );
}

function ReelModal({
  reels,
  selectedReel,
  onClose,
  onGo,
  videoRef,
}: {
  reels: Reel[];
  selectedReel: Reel;
  onClose: () => void;
  onGo: (dir: 1 | -1) => void;
  videoRef: RefObject<HTMLVideoElement | null>;
}) {
  return (
    <div className="reel-modal-root fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-0 backdrop-blur-md md:p-6">
      <button type="button" className="reel-modal-close" onClick={onClose} aria-label="Close reel">
        <IoIosClose size={26} />
      </button>

      {reels.length > 1 ? (
        <>
          <button type="button" className="reel-modal-nav reel-modal-nav-left" onClick={() => onGo(-1)} aria-label="Previous reel">
            <IoChevronBack size={20} />
          </button>
          <button type="button" className="reel-modal-nav reel-modal-nav-right" onClick={() => onGo(1)} aria-label="Next reel">
            <IoChevronForward size={20} />
          </button>
        </>
      ) : null}

      <div className="reel-modal-content relative flex w-full max-w-4xl flex-col overflow-hidden rounded-none bg-white shadow-2xl md:flex-row md:rounded-3xl">
        <div className="reel-modal-video-shell flex items-center justify-center bg-black">
          <video
            key={selectedReel.id}
            ref={videoRef}
            src={selectedReel.videoUrl}
            poster={selectedReel.thumbnailUrl || getCloudinaryVideoPoster(selectedReel.videoUrl) || undefined}
            muted
            playsInline
            controls
            preload="metadata"
            className="h-full max-h-[80vh] w-full object-cover md:max-h-[75vh]"
          />
          <div className="reel-video-top-fade" />
          <div className="reel-video-bottom-fade" />
        </div>

        <div className="reel-modal-info flex flex-col justify-between bg-white p-6 md:p-10">
          <div>
            <div className="mb-4 inline-flex items-center gap-1.5 rounded-md bg-gray-100 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-gray-700">
              Verified Review
            </div>
            <div className="relative pb-2">
              <FaQuoteLeft className="absolute -left-4 -top-4 -z-10 text-6xl text-gray-100" />
              <blockquote className="modal-desc-clamp z-10 text-base font-medium italic leading-relaxed text-gray-800 md:text-lg">
                &quot;{selectedReel.description}&quot;
              </blockquote>
            </div>
          </div>

          <div className="mt-6 flex items-center justify-between gap-4 border-t border-gray-100 pt-6">
            <div>
              <h3 className="text-base font-bold leading-tight text-gray-900">{selectedReel.title}</h3>
              <p className="mt-0.5 text-xs font-semibold uppercase tracking-wider text-gray-500">
                {selectedReel.designation || "Customer"}
              </p>
            </div>
            {selectedReel.date ? <span className="text-xs font-medium text-gray-400">{selectedReel.date}</span> : null}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function InstagramReelsMarquee() {
  const [reels, setReels] = useState<Reel[]>([]);
  const [loading, setLoading] = useState(true);
  const [enabled, setEnabled] = useState(true);
  const [handle, setHandle] = useState("");
  const [openIdx, setOpenIdx] = useState<number | null>(null);
  const seededRef = useRef(false);
  const modalVideoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    let cancelled = false;
    const retryTimers: number[] = [];

    const load = async (attempt = 0) => {
      if (!seededRef.current) setLoading(true);
      const cached = seedCachedReels();
      if (cached.reels.length) {
        setEnabled(cached.enabled);
        setHandle(cached.handle);
        setReels(cached.reels);
        setLoading(false);
        seededRef.current = true;
      }

      try {
        const result = await loadReelSources();
        if (cancelled) return;
        setEnabled(result.enabled);
        setHandle(result.handle);
        setReels(result.reels);
        seededRef.current = result.reels.length > 0;

        if (result.shouldRetry && canRetry(attempt)) {
          retryTimers.push(window.setTimeout(() => void load(attempt + 1), getRetryDelay(attempt)));
          return;
        }
      } catch (error) {
        console.error("Video testimonials load error:", error);
        if (!seededRef.current) {
          setEnabled(true);
          setHandle(defaultPublicSettings.storeName || "Jeevan Wellness");
          setReels(MOCK_REELS);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();
    return () => {
      cancelled = true;
      retryTimers.forEach((timer) => window.clearTimeout(timer));
    };
  }, []);

  useEffect(() => {
    const video = modalVideoRef.current;
    if (openIdx === null || !video) return;
    video.currentTime = 0;
    video.muted = true;
    video.pause();
  }, [openIdx]);

  const marqueeItems = useMemo(() => {
    if (!reels.length) return [];
    const repeatedHalf = Array.from({ length: 2 }).flatMap(() => reels);
    return [...repeatedHalf, ...repeatedHalf];
  }, [reels]);

  const selectedReel = openIdx !== null ? reels[openIdx] : null;
  const hasReal = reels.length > 0;
  const displayHandle = (handle || selectedReel?.username || "Video testimonials").replace(/^@+/, "");

  if (!loading && (!enabled || !hasReal)) return null;

  return (
    <section className="overflow-hidden bg-gradient-to-b from-transparent via-gray-50/50 to-transparent py-10 md:py-6">
      <div className="mx-auto mb-8 max-w-7xl px-4 md:px-6">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <h2 className="text-2xl font-bold tracking-tight text-gray-900 md:text-3xl">Customer Stories</h2>
          <span className="sr-only">@{displayHandle}</span>
        </div>
      </div>

      {loading && !hasReal ? <LoadingReels /> : <ReelsTrack reels={reels} marqueeItems={marqueeItems} onOpen={setOpenIdx} />}

      {selectedReel && openIdx !== null ? (
        <ReelModal
          reels={reels}
          selectedReel={selectedReel}
          onClose={() => {
            modalVideoRef.current?.pause();
            setOpenIdx(null);
          }}
          onGo={(dir) => setOpenIdx((openIdx + dir + reels.length) % reels.length)}
          videoRef={modalVideoRef}
        />
      ) : null}

      <ReelsStyles />
    </section>
  );
}
