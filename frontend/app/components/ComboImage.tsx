import { COMBO } from "../lib/combo";

type Props = { className?: string; eager?: boolean; sizes?: string };

export default function ComboImage({ className, eager = false, sizes = "(max-width: 640px) 90vw, 45vw" }: Props) {
  return (
    // The supplied artwork is compressed once at build time and served directly.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      className={className}
      src={COMBO.image}
      srcSet="/images/ar-clean-pack-480.webp 480w, /images/ar-clean-pack-800.webp 800w, /images/ar-clean-pack-1200.webp 1200w"
      sizes={sizes}
      alt="AR CLEAN Combo Pack: cleaning concentrate, glass cleaner, dish wash liquid and toilet cleaner — ₹299"
      width={1254}
      height={1254}
      loading={eager ? "eager" : "lazy"}
      fetchPriority={eager ? "high" : undefined}
      decoding="async"
    />
  );
}
