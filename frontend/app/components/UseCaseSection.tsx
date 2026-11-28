import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";

const spaces = [
  { key: "kitchen", title: "Kitchen Cleaning", product: "Dish Wash Liquid", alt: "Bright contemporary kitchen with pale counters, a stainless sink and a green plant" },
  { key: "glass", title: "Glass & Mirror Cleaning", product: "Glass Cleaner", alt: "Sunlit full-height glass windows overlooking a green garden" },
  { key: "bathroom", title: "Bathroom Cleaning", product: "Toilet Cleaner", alt: "Warm neutral bathroom with a white toilet, oak vanity and mirror" },
];

export default function UseCaseSection() {
  return <section id="use-cases" className="ar-use-cases" aria-labelledby="use-cases-title"><div className="ar-container">
    <div className="ar-use-cases-grid">
      <div className="ar-use-cases-intro"><span className="ar-eyebrow">EVERY CORNER, CONSIDERED</span><h2 id="use-cases-title">Made for the<br /> spaces you<br /> <span className="ar-underline">live in.</span></h2><p>Everyday cleaning essentials for your kitchen, glass, bathroom and more.</p><Link href="/product" className="ar-text-link">One combo for your home <ArrowRight size={15} /></Link></div>
      {spaces.map(space => <Link key={space.key} href="/product#usage" className="ar-use-case-card" aria-label={`Explore ${space.title} with ${space.product}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`/images/use-cases/${space.key}-900.webp`} srcSet={`/images/use-cases/${space.key}-512.webp 512w, /images/use-cases/${space.key}-900.webp 900w`} sizes="(max-width: 540px) 90vw, (max-width: 1000px) 30vw, 25vw" width={900} height={600} alt={space.alt} loading="lazy" decoding="async" />
        <div className="ar-use-case-caption"><span className="ar-use-case-label">{space.title}<ArrowUpRight size={16} /></span><span className="ar-use-case-product">{space.product}</span></div>
      </Link>)}
    </div>
    <p className="ar-use-case-note">A dedicated essential for every routine. Follow the directions on each bottle.</p>
  </div></section>;
}
