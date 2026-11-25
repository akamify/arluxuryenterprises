export type GalleryProps = {
  title: string;
  images: string[];
  video?: string;
  rating?: number;
  reviews?: number;
  highlights?: { key: string; value: string }[];
  selectedColor?: string | null;
  selectedSize?: string | null;
};

export type Media = { type: "image" | "video"; src: string };

export type ShareHandler = (event: MouseEvent) => void;
import type { MouseEvent } from "react";
