"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { MouseEvent, TouchEvent } from "react";
import DesktopGallery from "./gallery/DesktopGallery";
import GalleryLightbox from "./gallery/GalleryLightbox";
import type { GalleryProps, Media } from "./gallery/gallery-types";
import MobileGallery from "./gallery/MobileGallery";
import { useDesktopHover } from "./gallery/useDesktopHover";

export default function Gallery({
  title,
  images,
  video,
  rating = 0,
  reviews = 0,
  selectedColor,
  selectedSize,
}: GalleryProps) {
  const media: Media[] = useMemo(() => {
    const list: Media[] = [];
    images.forEach((image) => {
      if (image) list.push({ type: "image", src: image });
    });
    if (video) list.push({ type: "video", src: video });
    return list;
  }, [images, video]);

  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const [zoom, setZoom] = useState(false);
  const [zoomOrigin, setZoomOrigin] = useState({ x: 50, y: 50 });
  const [closing, setClosing] = useState(false);
  const [mobileActiveIndex, setMobileActiveIndex] = useState(0);
  const [videoPlaying, setVideoPlaying] = useState(true);
  const [videoMuted, setVideoMuted] = useState(true);
  const [portalReady, setPortalReady] = useState(false);
  const [activeDesktopIndex, setActiveDesktopIndex] = useState(0);
  const [touchStartX, setTouchStartX] = useState<number | null>(null);
  const fullVideoRef = useRef<HTMLVideoElement | null>(null);
  const mobileScrollRef = useRef<HTMLDivElement | null>(null);
  const desktopHover = useDesktopHover();

  useEffect(() => {
    queueMicrotask(() => setOpenIndex(null));
    setActiveDesktopIndex(0);
    setMobileActiveIndex(0);
  }, [title]);

  useEffect(() => {
    setPortalReady(true);
  }, []);

  useEffect(() => {
    if (openIndex === null) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [openIndex]);

  useEffect(() => {
    queueMicrotask(() => {
      setZoom(false);
      setVideoPlaying(true);
      setVideoMuted(true);
    });
  }, [openIndex]);

  const go = (dir: 1 | -1) => {
    if (openIndex === null || media.length === 0) return;
    setOpenIndex((openIndex + dir + media.length) % media.length);
  };

  const requestClose = () => {
    if (closing) return;
    setClosing(true);
    setTimeout(() => {
      setOpenIndex(null);
      setClosing(false);
    }, 520);
  };

  const handleMobileScroll = () => {
    const element = mobileScrollRef.current;
    if (!element || element.scrollWidth <= element.clientWidth) return;
    const index = Math.round(
      (element.scrollLeft / (element.scrollWidth - element.clientWidth)) * (media.length - 1),
    );
    setMobileActiveIndex(Math.max(0, Math.min(media.length - 1, index)));
  };

  const handleTouchStart = (event: TouchEvent) => {
    setTouchStartX(event.touches[0].clientX);
  };

  const handleTouchEnd = (event: TouchEvent) => {
    if (touchStartX === null) return;
    const diff = touchStartX - event.changedTouches[0].clientX;
    if (diff > 40) go(1);
    if (diff < -40) go(-1);
    setTouchStartX(null);
  };

  const toggleFullVideoPlayback = () => {
    const videoEl = fullVideoRef.current;
    if (!videoEl) return;
    if (videoEl.paused) {
      videoEl.play().then(() => setVideoPlaying(true)).catch(() => setVideoPlaying(false));
      return;
    }
    videoEl.pause();
    setVideoPlaying(false);
  };

  const toggleFullVideoMute = () => {
    const videoEl = fullVideoRef.current;
    const nextMuted = !videoMuted;
    setVideoMuted(nextMuted);
    if (videoEl) videoEl.muted = nextMuted;
  };

  const shareProduct = (event: MouseEvent) => {
    event.stopPropagation();
    try {
      const url = new URL(window.location.href);
      if (selectedColor) url.searchParams.set("color", selectedColor);
      if (selectedSize) url.searchParams.set("size", selectedSize);
      navigator?.share?.({ title, url: url.toString() }).catch(() => {});
    } catch {
      navigator?.share?.({ title, url: window.location.href }).catch(() => {});
    }
  };

  return (
    <>
      <MobileGallery
        media={media}
        mobileActiveIndex={mobileActiveIndex}
        mobileScrollRef={mobileScrollRef}
        onMobileScroll={handleMobileScroll}
        onOpen={setOpenIndex}
        rating={rating}
        reviews={reviews}
        shareProduct={shareProduct}
        title={title}
      />

      <DesktopGallery
        activeDesktopIndex={activeDesktopIndex}
        media={media}
        onOpen={setOpenIndex}
        onSelect={setActiveDesktopIndex}
        rating={rating}
        reviews={reviews}
        shareProduct={shareProduct}
        title={title}
        {...desktopHover}
      />

      <GalleryLightbox
        backdropClass={closing ? "animate-backdrop-rev" : "animate-backdrop"}
        closing={closing}
        fullVideoRef={fullVideoRef}
        media={media}
        onClose={requestClose}
        onGo={go}
        onTouchEnd={handleTouchEnd}
        onTouchStart={handleTouchStart}
        openIndex={openIndex}
        panelClass={closing ? "animate-pop-rev" : "animate-pop"}
        portalReady={portalReady}
        setVideoMuted={setVideoMuted}
        setVideoPlaying={setVideoPlaying}
        setZoom={setZoom}
        setZoomOrigin={setZoomOrigin}
        title={title}
        toggleFullVideoMute={toggleFullVideoMute}
        toggleFullVideoPlayback={toggleFullVideoPlayback}
        videoMuted={videoMuted}
        videoPlaying={videoPlaying}
        zoom={zoom}
        zoomOrigin={zoomOrigin}
      />
    </>
  );
}
