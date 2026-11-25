"use client";

import { createPortal } from "react-dom";
import type { Dispatch, RefObject, SetStateAction, TouchEvent } from "react";
import { IoIosClose } from "react-icons/io";
import {
  IoChevronBack,
  IoChevronForward,
  IoPause,
  IoPlay,
  IoVolumeHigh,
  IoVolumeMute,
} from "react-icons/io5";
import type { Media } from "./gallery-types";

type Props = {
  backdropClass: string;
  closing: boolean;
  fullVideoRef: RefObject<HTMLVideoElement | null>;
  media: Media[];
  onClose: () => void;
  onGo: (dir: 1 | -1) => void;
  onTouchEnd: (event: TouchEvent) => void;
  onTouchStart: (event: TouchEvent) => void;
  openIndex: number | null;
  panelClass: string;
  portalReady: boolean;
  setVideoMuted: (muted: boolean) => void;
  setVideoPlaying: (playing: boolean) => void;
  setZoom: Dispatch<SetStateAction<boolean>>;
  setZoomOrigin: (origin: { x: number; y: number }) => void;
  title: string;
  toggleFullVideoMute: () => void;
  toggleFullVideoPlayback: () => void;
  videoMuted: boolean;
  videoPlaying: boolean;
  zoom: boolean;
  zoomOrigin: { x: number; y: number };
};

function LightboxImage({
  media,
  setZoom,
  setZoomOrigin,
  title,
  zoom,
  zoomOrigin,
}: Pick<Props, "setZoom" | "setZoomOrigin" | "title" | "zoom" | "zoomOrigin"> & {
  media: Media;
}) {
  return (
    <div className="flex max-h-[90vh] items-center justify-center overflow-hidden rounded-2xl bg-white">
      <img
        src={media.src}
        alt={title}
        onClick={(event) => {
          const rect = (event.target as HTMLImageElement).getBoundingClientRect();
          setZoomOrigin({
            x: ((event.clientX - rect.left) / rect.width) * 100,
            y: ((event.clientY - rect.top) / rect.height) * 100,
          });
          setZoom((current) => !current);
        }}
        style={{ transformOrigin: `${zoomOrigin.x}% ${zoomOrigin.y}%` }}
        className={`h-full max-h-[85vh] w-full object-contain transition-transform duration-200 ${
          zoom ? "scale-[2] cursor-zoom-out" : "cursor-zoom-in hover:scale-105"
        }`}
      />
    </div>
  );
}

function LightboxVideo({
  fullVideoRef,
  media,
  setVideoMuted,
  setVideoPlaying,
  toggleFullVideoMute,
  toggleFullVideoPlayback,
  videoMuted,
  videoPlaying,
}: Pick<
  Props,
  | "fullVideoRef"
  | "setVideoMuted"
  | "setVideoPlaying"
  | "toggleFullVideoMute"
  | "toggleFullVideoPlayback"
  | "videoMuted"
  | "videoPlaying"
> & { media: Media }) {
  return (
    <div className="relative overflow-hidden rounded-2xl bg-black">
      <video
        ref={fullVideoRef}
        src={media.src}
        className="h-full max-h-[85vh] w-full object-contain"
        onClick={(event) => event.stopPropagation()}
        muted={videoMuted}
        autoPlay
        loop
        playsInline
        preload="metadata"
        onPlay={() => setVideoPlaying(true)}
        onPause={() => setVideoPlaying(false)}
        onVolumeChange={(event) => setVideoMuted(event.currentTarget.muted)}
      />

      <div className="absolute bottom-6 left-1/2 z-[10001] flex -translate-x-1/2 items-center gap-3 rounded-full border border-white/20 bg-black/55 px-3 py-2 text-white shadow-lg backdrop-blur-md">
        <button
          type="button"
          aria-label={videoPlaying ? "Pause video" : "Play video"}
          onClick={(event) => {
            event.stopPropagation();
            toggleFullVideoPlayback();
          }}
          className="grid h-9 w-9 place-items-center rounded-full bg-white text-black transition hover:scale-105 active:scale-95"
        >
          {videoPlaying ? <IoPause size={18} /> : <IoPlay size={18} />}
        </button>
        <button
          type="button"
          aria-label={videoMuted ? "Unmute video" : "Mute video"}
          onClick={(event) => {
            event.stopPropagation();
            toggleFullVideoMute();
          }}
          className="grid h-9 w-9 place-items-center rounded-full bg-white text-black transition hover:scale-105 active:scale-95"
        >
          {videoMuted ? <IoVolumeMute size={18} /> : <IoVolumeHigh size={18} />}
        </button>
      </div>
    </div>
  );
}

export default function GalleryLightbox(props: Props) {
  const { media, openIndex, portalReady } = props;
  const activeMedia = openIndex !== null ? media[openIndex] : null;
  if (!portalReady || openIndex === null || !activeMedia) return null;

  return createPortal(
    <div
      className={`fixed inset-0 isolate z-[9999] flex items-center justify-center bg-white/96 p-4 backdrop-blur-md ${props.backdropClass}`}
      onClick={props.onClose}
    >
      <button
        aria-label="Close gallery"
        className="absolute right-4 top-4 z-[10002] flex h-10 w-10 items-center justify-center rounded-full border border-[#00370c]/15 bg-white/95 text-[#00370c] shadow-md transition hover:scale-105 active:scale-95 sm:right-5 sm:top-5 sm:h-11 sm:w-11"
        onClick={(event) => {
          event.stopPropagation();
          props.onClose();
        }}
      >
        <IoIosClose size={28} />
      </button>

      {media.length > 1 ? (
        <>
          <div className="absolute left-1/2 top-4 z-[10002] -translate-x-1/2 rounded-full border border-[#00370c]/15 bg-white/90 px-3.5 py-1 text-xs font-bold text-[#00370c] shadow-sm backdrop-blur-md">
            {openIndex + 1} / {media.length}
          </div>
          <button
            aria-label="Previous product image"
            className="absolute left-2 z-[10002] flex h-10 w-10 items-center justify-center rounded-full border border-[#00370c]/15 bg-white/95 text-[#00370c] shadow-lg transition hover:scale-110 active:scale-95 sm:left-4 sm:h-11 sm:w-11 md:left-8"
            onClick={(event) => {
              event.stopPropagation();
              props.onGo(-1);
            }}
          >
            <IoChevronBack size={22} />
          </button>
          <button
            aria-label="Next product image"
            className="absolute right-2 z-[10002] flex h-10 w-10 items-center justify-center rounded-full border border-[#00370c]/15 bg-white/95 text-[#00370c] shadow-lg transition hover:scale-110 active:scale-95 sm:right-4 sm:h-11 sm:w-11 md:right-8"
            onClick={(event) => {
              event.stopPropagation();
              props.onGo(1);
            }}
          >
            <IoChevronForward size={22} />
          </button>
        </>
      ) : null}

      <div
        className={`relative z-[10000] flex w-full max-w-4xl items-center justify-center ${props.panelClass}`}
        onClick={(event) => event.stopPropagation()}
        onTouchStart={props.onTouchStart}
        onTouchEnd={props.onTouchEnd}
      >
        <div key={openIndex} className="w-full animate-pop">
          {activeMedia.type === "image" ? (
            <LightboxImage {...props} media={activeMedia} />
          ) : (
            <LightboxVideo {...props} media={activeMedia} />
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}
