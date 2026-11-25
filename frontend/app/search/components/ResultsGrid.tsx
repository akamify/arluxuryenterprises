"use client";

import { useRouter } from "next/navigation";
import HoverImage from "../../components/HoverImage";
import { buildProductHref } from "../../utils/productUrl";

type Product = {
  product_id: number;
  name?: string;
  title?: string;
  selling_price?: number;
  price?: number;
  product_image?: string[];
  status?: string;
  colors?: string[];
  sizes?: string[];
  matchedColor?: string;
  colorVariants?: {
    color?: string;
    images?: string[];
    price?: number;
    discountedPrice?: number;
    sizes?: { label?: string; stock?: number }[];
  }[];
};

type Props = {
  products: Product[];
  loading: boolean;
  emptyMessage?: string;
  columns?: number;
};

const normalizeHex = (value?: string) => {
  if (!value) return "";
  const raw = value.replace("#", "").trim();
  if (!/^[0-9a-fA-F]{3,6}$/.test(raw)) return "";
  const hex = raw.length === 3 ? raw.split("").map((c) => c + c).join("") : raw;
  return hex.toLowerCase();
};

const colorEquals = (a?: string, b?: string) => {
  if (!a || !b) return false;
  const hexA = normalizeHex(a);
  const hexB = normalizeHex(b);
  if (hexA && hexB) return hexA === hexB;
  return a.toLowerCase().trim() === b.toLowerCase().trim();
};

export default function ResultsGrid({ products, loading, emptyMessage, columns = 3 }: Props) {
  const router = useRouter();
  const gridClass =
    columns === 4
      ? "grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4"
      : columns === 6
        ? "grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6"
        : "grid-cols-2 md:grid-cols-3";

  if (loading) {
    const count = columns === 4 ? 8 : columns === 6 ? 12 : 6;
    return (
      <div className={`grid gap-4 ${gridClass}`}>
        {Array.from({ length: count }).map((_, i) => (
          <div key={i} className="bg-white w-full flex gap-3 md:flex-col">
            <div className="w-28 sm:w-32 md:w-full md:aspect-[3/4] bg-black/5 overflow-hidden rounded-[3px] animate-pulse" />
            <div className="flex-1 pt-1 md:pt-3 grid gap-2">
              <div className="h-3 w-4/5 bg-black/10 rounded-[3px] animate-pulse" />
              <div className="h-3 w-2/5 bg-black/10 rounded-[3px] animate-pulse" />
              <div className="h-3 w-3/5 bg-black/10 rounded-[3px] animate-pulse" />
            </div>
          </div>
        ))}
      </div>
    );
  }
  if (!products.length) {
    return <p className="text-sm text-[var(--muted)]">{emptyMessage || "No products found."}</p>;
  }

  return (
    <div className={`grid gap-4 ${gridClass}`}>
      {products.map((p) => {
        const matchedVariant = p.matchedColor
          ? p.colorVariants?.find((v) => colorEquals(v.color, p.matchedColor))
          : undefined;
        const fallbackVariant = p.colorVariants?.[0];
        const variant = matchedVariant || fallbackVariant;
        const variantSize = variant?.sizes?.find((s) => (s?.stock ?? 0) > 0) || variant?.sizes?.[0];
        const selectedColor = p.matchedColor || variant?.color || p.colors?.[0] || "";
        const selectedSize = variantSize?.label || p.sizes?.[0] || "";
        const mrp = variant?.price ?? p.price ?? 0;
        const selling = variant?.discountedPrice ?? p.selling_price ?? variant?.price ?? p.price ?? 0;
        const discount = mrp && selling && mrp > selling ? Math.round(((mrp - selling) / mrp) * 100) : 0;
        const images = variant?.images?.length ? variant.images : p.product_image || [];

        return (
          <div
            key={p.product_id}
            className="bg-white w-full flex gap-3 md:flex-col cursor-pointer"
            onClick={() => {
              router.push(
                buildProductHref({
                  id: p.product_id,
                  name: p.name || p.title || "product",
                  color: selectedColor,
                  size: selectedSize,
                }),
              );
            }}
          >
            <div className="w-28 sm:w-32 md:w-full md:aspect-[3/4] bg-[rgba(0,0,0,0.04)] overflow-hidden rounded-[3px]">
              {images?.length ? (
                <HoverImage
                  images={images}
                  alt={p.title || p.name || "product"}
                  className="w-full h-full aspect-[3/4] rounded-[3px] bg-black/5"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-xs text-[var(--muted)]">No image</div>
              )}
            </div>
            <div className="flex-1 pt-1 md:pt-3">
              <h3 className="font-semibold text-sm line-clamp-2">{p.name || p.title || "Untitled"}</h3>
              <div className="flex items-center gap-2 text-sm mt-1">
                <span className="font-semibold">₹{selling || "-"}</span>
                <span className="text-xs text-[var(--muted)] line-through">₹{mrp || "-"}</span>
                {discount > 0 && <span className="text-xs font-semibold text-green-700">{discount}% off</span>}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
