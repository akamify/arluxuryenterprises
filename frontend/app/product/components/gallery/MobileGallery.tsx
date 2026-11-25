"use client";

import type { RefObject } from "react";
import { FaStar } from "react-icons/fa";
import { Share2, ZoomIn } from "lucide-react";
import type { Media, ShareHandler } from "./gallery-types";

type Props = {
  media: Media[];
  mobileActiveIndex: number;
  mobileScrollRef: RefObject<HTMLDivElement | null>;
  onMobileScroll: () => void;
  onOpen: (index: number) => void;
  rating: number;
  reviews: number;
  shareProduct: ShareHandler;
  title: string;
};

export default function MobileGallery({
  media,
  mobileActiveIndex,
  mobileScrollRef,
  onMobileScroll,
  onOpen,
  rating,
  reviews,
  shareProduct,
  title,
}: Props) {
  return (
    <div className="relative md:hidden" id="hero-trigger">
      <div
        ref={mobileScrollRef}
        className="scrollbar-hide flex snap-x snap-mandatory overflow-x-auto"
        onScroll={onMobileScroll}
      >
        {media.length === 0 ? (
          <div className="flex aspect-[4/5] w-full flex-shrink-0 snap-center items-center justify-center rounded-none bg-[#F6FAF4]">
            <span className="text-sm text-[#717a6e]">No image</span>
          </div>
        ) : (
          media.map((item, index) => (
            <div
              key={`${item.src}-${index}`}
              className="relative aspect-[4/5] w-full flex-shrink-0 snap-center overflow-hidden bg-[#F6FAF4]"
              role="button"
              tabIndex={0}
              onClick={() => onOpen(index)}
              onKeyDown={(event) => event.key === "Enter" && onOpen(index)}
            >
              {item.type === "image" ? (
                <img
                  src={item.src}
                  alt={`${title} image ${index + 1}`}
                  className="h-full w-full object-contain object-center p-6"
                  loading={index === 0 ? "eager" : "lazy"}
                />
              ) : (
                <video
                  src={item.src}
                  className="h-full w-full bg-black object-cover"
                  muted
                  autoPlay
                  loop
                  playsInline
                  preload="none"
                />
              )}
            </div>
          ))
        )}
      </div>

      <div className="absolute left-4 top-4 z-10 flex gap-2">
        <button
          aria-label="Share product"
          className="flex h-9 w-9 items-center justify-center rounded-full border border-[#00370c]/10 bg-white/90 shadow-sm backdrop-blur-md transition-colors hover:bg-white"
          onClick={shareProduct}
        >
          <Share2 size={15} className="text-[#00370c]" />
        </button>
        <button
          aria-label="View fullscreen"
          className="flex h-9 w-9 items-center justify-center rounded-full border border-[#00370c]/10 bg-white/90 shadow-sm backdrop-blur-md transition-colors hover:bg-white"
          onClick={(event) => {
            event.stopPropagation();
            onOpen(mobileActiveIndex);
          }}
        >
          <ZoomIn size={15} className="text-[#00370c]" />
        </button>
      </div>

      {rating > 0 ? (
        <div className="absolute bottom-8 right-4 z-10 flex items-center gap-1 rounded-full border border-[#0c5019]/20 bg-[#EAF3E8]/90 px-3 py-1 shadow-sm backdrop-blur-sm">
          <FaStar className="text-[#0c5019]" size={11} />
          <span className="text-xs font-bold text-[#00370c]">{rating.toFixed(1)}</span>
          {reviews > 0 ? <span className="text-[11px] font-medium text-[#41493e]/70">({reviews})</span> : null}
        </div>
      ) : null}

      {media.length > 1 ? (
        <div className="pointer-events-none absolute bottom-3 left-6 right-6 z-10">
          <div className="h-1 w-full overflow-hidden rounded-full bg-[#00370c]/15 backdrop-blur-xs">
            <div
              className="h-full rounded-full bg-[#00370c] transition-all duration-300 ease-out"
              style={{ width: `${((mobileActiveIndex + 1) / media.length) * 100}%` }}
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}
