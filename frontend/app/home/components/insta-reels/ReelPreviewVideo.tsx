"use client";

import { useEffect, useRef, useState } from "react";
import { getCloudinaryVideoPoster, optimizeCloudinaryUrl } from "../../../utils/mediaUrl";
import type { Reel } from "./reels-types";

type Props = {
  reel: Reel;
};

export default function ReelPreviewVideo({ reel }: Props) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [shouldAttachVideo, setShouldAttachVideo] = useState(false);

  useEffect(() => {
    const root = rootRef.current;
    if (!root || !("IntersectionObserver" in window)) {
      setShouldAttachVideo(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setShouldAttachVideo(true);
      },
      { rootMargin: "320px 0px", threshold: 0.01 },
    );

    observer.observe(root);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = true;
    video.defaultMuted = true;
    video.playsInline = true;
  }, [reel.videoUrl, shouldAttachVideo]);

  const playPreview = () => {
    const video = videoRef.current;
    if (!video) return;
    video.currentTime = video.currentTime || 0;
    void video.play().catch(() => undefined);
  };

  const pausePreview = () => {
    const video = videoRef.current;
    if (!video) return;
    video.pause();
  };

  const thumbnailUrl = reel.thumbnailUrl || getCloudinaryVideoPoster(reel.videoUrl);
  const poster = thumbnailUrl
    ? optimizeCloudinaryUrl(thumbnailUrl, { width: 480 })
    : undefined;

  return (
    <div
      ref={rootRef}
      className="absolute inset-0 bg-slate-100"
      onMouseEnter={playPreview}
      onMouseLeave={pausePreview}
      onFocus={playPreview}
      onBlur={pausePreview}
    >
      {poster ? (
        <img
          src={poster}
          alt=""
          aria-hidden="true"
          loading="lazy"
          decoding="async"
          className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
        />
      ) : null}

      {shouldAttachVideo ? (
        <video
          ref={videoRef}
          src={reel.videoUrl}
          poster={poster}
          muted
          playsInline
          preload="none"
          aria-label={reel.title}
          className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
        />
      ) : null}
    </div>
  );
}
