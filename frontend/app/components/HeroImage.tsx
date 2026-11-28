export default function HeroImage() {
  return <div className="ar-hero-art">
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img
      src="/images/ar-clean-hero-1080.webp"
      srcSet="/images/ar-clean-hero-640.webp 640w, /images/ar-clean-hero-1080.webp 1080w, /images/ar-clean-hero-1600.webp 1600w"
      sizes="(max-width: 900px) 100vw, 68vw"
      width={1672}
      height={941}
      alt="The four AR CLEAN essentials on a marble stand: floor cleaner concentrate, glass cleaner, dish wash liquid and toilet cleaner"
      loading="eager"
      fetchPriority="high"
      decoding="async"
    />
  </div>;
}
