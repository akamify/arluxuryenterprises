"use client";

import { useEffect, useRef, useState } from "react";
import ProductLandscapeVideo from "../../product/components/ProductLandscapeVideo";
import { cachedFetch } from "../../utils/cachedFetch";

type Product = {
  video_url?: string;
  video?: string;
};

const PRODUCT_ENDPOINT = "/api/user/show-product?page=1&limit=1";

function getProductsFromPayload(payload: unknown): Product[] {
  if (!payload || typeof payload !== "object") return [];
  const data = payload as { products?: Product[]; data?: { products?: Product[] } | Product[] };
  if (Array.isArray(data.products)) return data.products;
  if (Array.isArray(data.data)) return data.data;
  if (data.data && !Array.isArray(data.data) && Array.isArray(data.data.products)) return data.data.products;
  return [];
}

function getProductVideo(payload: unknown) {
  const product = getProductsFromPayload(payload)[0];
  return product?.video_url || product?.video || "";
}

export default function HomeProductVideo() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const [nearViewport, setNearViewport] = useState(false);
  const [videoUrl, setVideoUrl] = useState("");

  useEffect(() => {
    const section = sectionRef.current;
    if (!section || !("IntersectionObserver" in window)) {
      setNearViewport(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setNearViewport(true);
          observer.disconnect();
        }
      },
      { rootMargin: "600px 0px" },
    );
    observer.observe(section);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    let mounted = true;

    const load = async () => {
      if (!nearViewport) return;

      try {
        const response = await cachedFetch(PRODUCT_ENDPOINT, undefined, 600000, true);
        const payload = await response.json();
        const nextVideo = getProductVideo(payload);
        if (mounted) setVideoUrl(nextVideo);
      } catch {
        if (mounted) setVideoUrl("");
      }
    };

    load();

    return () => {
      mounted = false;
    };
  }, [nearViewport]);

  return (
    <section
      ref={sectionRef}
      className={videoUrl ? "px-2 py-3 md:py-6" : "h-px px-2 py-0"}
    >
      {videoUrl ? <ProductLandscapeVideo src={videoUrl} /> : null}
    </section>
  );
}
