"use client";

import { useEffect, useMemo, useState } from "react";
import { getCloudinaryVideoPoster, optimizeCloudinaryUrl } from "../../utils/mediaUrl";

type Props = {
  src: string;
  poster?: string;
};

export default function ProductLandscapeVideo({ src, poster }: Props) {
  const [failedSource, setFailedSource] = useState("");
  const [posterFailed, setPosterFailed] = useState(false);
  const [showPoster, setShowPoster] = useState(true);

  useEffect(() => {
    setFailedSource("");
    setPosterFailed(false);
    setShowPoster(true);
  }, [src]);

  const posterSrc = useMemo(() => {
    const rawPoster = poster || getCloudinaryVideoPoster(src);
    return rawPoster ? optimizeCloudinaryUrl(rawPoster, { width: 1280 }) : "";
  }, [poster, src]);

  if (!src || failedSource === src) return null;

  return (
    <section className="relative mx-auto w-full max-w-4xl px-0 py-3 font-sans lg:max-w-5xl">
      <div className="relative aspect-video max-h-[65vh] w-full overflow-hidden rounded-2xl border border-white/20 bg-black shadow-[0_20px_50px_rgba(0,0,0,0.3)] ring-1 ring-slate-900/10">
        {posterSrc && !posterFailed && showPoster ? (
          <img
            src={posterSrc}
            alt=""
            aria-hidden="true"
            loading="lazy"
            decoding="async"
            className="pointer-events-none absolute inset-0 z-10 h-full w-full bg-black object-contain transition-opacity duration-300"
            onError={() => setPosterFailed(true)}
          />
        ) : null}
        <video
          key={src}
          src={src}
          poster={posterSrc && !posterFailed ? posterSrc : undefined}
          className="h-full w-full bg-black object-contain"
          muted
          playsInline
          controls
          preload="metadata"
          onLoadedMetadata={() => setShowPoster(false)}
          onLoadedData={() => setShowPoster(false)}
          onPlay={() => setShowPoster(false)}
          onCanPlay={() => {
            setFailedSource("");
            setShowPoster(false);
          }}
          onError={() => setFailedSource(src)}
        />
      </div>
    </section>
  );
}
