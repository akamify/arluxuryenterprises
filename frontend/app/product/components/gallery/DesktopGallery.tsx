"use client";

import type { MouseEvent } from "react";
import { FaStar } from "react-icons/fa";
import { IoPlay } from "react-icons/io5";
import { Share2, ZoomIn } from "lucide-react";
import type { Media, ShareHandler } from "./gallery-types";

type Props = {
  activeDesktopIndex: number;
  desktopHoverPos: { x: number; y: number };
  isDesktopHovered: boolean;
  media: Media[];
  handleDesktopMouseEnter: (event: MouseEvent<HTMLDivElement>) => void;
  handleDesktopMouseLeave: () => void;
  handleDesktopMouseMove: (event: MouseEvent<HTMLDivElement>) => void;
  onOpen: (index: number) => void;
  onSelect: (index: number) => void;
  rating: number;
  reviews: number;
  shareProduct: ShareHandler;
  title: string;
};

function Thumbnail({
  isActive,
  item,
  index,
  onSelect,
  title,
}: {
  isActive: boolean;
  item: Media;
  index: number;
  onSelect: (index: number) => void;
  title: string;
}) {
  return (
    <button
      type="button"
      aria-label={`View image ${index + 1}`}
      className={`relative h-20 w-full shrink-0 overflow-hidden rounded-xl border-2 bg-[#F6FAF4] transition-all duration-200 lg:h-24 ${
        isActive
          ? "scale-[1.02] border-[#0c5019] shadow-[0_4px_12px_rgba(12,80,25,0.15)]"
          : "border-transparent opacity-60 hover:border-[#0c5019]/30 hover:opacity-100"
      }`}
      onClick={() => onSelect(index)}
    >
      {item.type === "image" ? (
        <img
          src={item.src}
          alt={`${title} thumbnail ${index + 1}`}
          className="h-full w-full object-contain object-center p-1.5 mix-blend-multiply"
        />
      ) : (
        <video src={item.src} className="h-full w-full bg-black object-cover" muted playsInline preload="none" />
      )}
      {item.type === "video" ? (
        <span className="absolute inset-0 grid place-items-center bg-black/25 text-white">
          <IoPlay size={14} />
        </span>
      ) : null}
    </button>
  );
}

function MainMedia({
  activeMedia,
  desktopHoverPos,
  isDesktopHovered,
  title,
}: {
  activeMedia?: Media;
  desktopHoverPos: { x: number; y: number };
  isDesktopHovered: boolean;
  title: string;
}) {
  if (activeMedia?.type === "video") {
    return (
      <video
        src={activeMedia.src}
        className="relative z-10 h-full w-full bg-black object-cover object-center"
        muted
        autoPlay
        loop
        playsInline
        preload="none"
      />
    );
  }

  const zoomScale = 2.2;
  const shiftX = (50 - desktopHoverPos.x) * (zoomScale - 1);
  const shiftY = (50 - desktopHoverPos.y) * (zoomScale - 1);

  return (
    <img
      src={activeMedia?.src || ""}
      alt={title}
      style={{
        transform: isDesktopHovered
          ? `translate3d(${shiftX}%, ${shiftY}%, 0) scale(${zoomScale})`
          : "translate3d(0, 0, 0) scale(1)",
        transition: isDesktopHovered
          ? "transform 0.08s cubic-bezier(0.2, 0, 0.2, 1)"
          : "transform 0.4s cubic-bezier(0.25, 1, 0.5, 1)",
        willChange: "transform",
      }}
      className="pointer-events-none relative z-10 max-h-full max-w-full object-contain object-center p-6 mix-blend-multiply lg:p-8"
      loading="eager"
    />
  );
}

export default function DesktopGallery({
  activeDesktopIndex,
  desktopHoverPos,
  isDesktopHovered,
  media,
  handleDesktopMouseEnter,
  handleDesktopMouseLeave,
  handleDesktopMouseMove,
  onOpen,
  onSelect,
  rating,
  reviews,
  shareProduct,
  title,
}: Props) {
  const activeMedia = media[activeDesktopIndex] || media[0];

  return (
    <div className="hidden w-full items-start gap-4 md:flex">
      {media.length > 1 ? (
        <div className="scrollbar-hide flex max-h-[420px] w-[80px] shrink-0 flex-col gap-3 overflow-y-auto pr-0.5 lg:max-h-[460px] lg:w-20">
          {media.map((item, index) => (
            <Thumbnail
              key={`${item.src}-${index}`}
              isActive={activeDesktopIndex === index}
              item={item}
              index={index}
              onSelect={onSelect}
              title={title}
            />
          ))}
        </div>
      ) : null}

      <div
        role="button"
        tabIndex={0}
        aria-label="Open fullscreen gallery"
        className="group relative flex h-[420px] flex-1 cursor-zoom-in items-center justify-center overflow-hidden rounded-2xl border border-[#00370c]/8 bg-[#F6FAF4] shadow-[0_12px_30px_rgba(12,80,25,0.05)] lg:h-[460px]"
        onClick={() => onOpen(activeDesktopIndex)}
        onKeyDown={(event) => event.key === "Enter" && onOpen(activeDesktopIndex)}
        onMouseEnter={handleDesktopMouseEnter}
        onMouseMove={handleDesktopMouseMove}
        onMouseLeave={handleDesktopMouseLeave}
      >
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-[#EAF3E8]/40 to-transparent opacity-60" />
        <div className="absolute right-4 top-4 z-30 flex gap-2">
          <button
            type="button"
            aria-label="Share product"
            className="grid h-9 w-9 place-items-center rounded-full border border-[#00370c]/15 bg-white/95 text-[#00370c] shadow-md backdrop-blur-md transition hover:scale-110 hover:bg-white active:scale-95"
            onClick={shareProduct}
          >
            <Share2 size={15} />
          </button>
          <button
            type="button"
            aria-label="Open fullscreen"
            className="grid h-9 w-9 place-items-center rounded-full border border-[#00370c]/15 bg-white/95 text-[#00370c] shadow-md backdrop-blur-md transition hover:scale-110 hover:bg-white active:scale-95"
            onClick={(event) => {
              event.stopPropagation();
              onOpen(activeDesktopIndex);
            }}
          >
            <ZoomIn size={15} />
          </button>
        </div>

        <MainMedia
          activeMedia={activeMedia}
          desktopHoverPos={desktopHoverPos}
          isDesktopHovered={isDesktopHovered}
          title={title}
        />

        {rating > 0 ? (
          <div className="absolute bottom-4 right-4 z-20 hidden items-center gap-1.5 rounded-full border border-[#0c5019]/20 bg-[#EAF3E8]/90 px-3 py-1.5 shadow-sm backdrop-blur-sm sm:flex">
            <FaStar className="text-[#0c5019]" size={12} />
            <span className="text-xs font-black text-[#00370c]">{rating.toFixed(1)}</span>
            {reviews > 0 ? <span className="text-[11px] font-semibold text-[#41493e]/70">({reviews})</span> : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}
