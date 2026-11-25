import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Check, Package } from "lucide-react";
import ComboImage from "../components/ComboImage";
import ComboContents from "../components/ComboContents";
import ComboFAQs from "../components/ComboFAQs";
import ComboPurchase from "../components/ComboPurchase";
import { COMBO, comboContents } from "../lib/combo";

export const metadata: Metadata = { title: "Home Cleaning Combo Pack — ₹299", description: COMBO.description, alternates: { canonical: "/product" }, openGraph: { title: "AR CLEAN Combo Pack — ₹299", description: COMBO.description, images: [{ url: COMBO.image, width: 800, height: 800, alt: "AR CLEAN original four-product combo pack" }] } };
export default function ProductPage() {
  return <main className="ar-product-page">
    <div className="ar-container"><nav className="ar-breadcrumb" aria-label="Breadcrumb"><Link href="/">Home</Link><span>/</span><span aria-current="page">Combo Pack</span></nav>
    <section className="ar-product-intro"><div className="ar-product-photo"><ComboImage eager /><span>Original product packaging</span></div><div className="ar-product-info"><span className="ar-eyebrow">AR CLEAN · HOME ESSENTIALS</span><h1>{COMBO.name}</h1><p className="ar-product-lead">A complete everyday combo. Four dedicated cleaning essentials, together in one convenient pack.</p><div className="ar-product-badge"><Package size={17} /> 4 bottles · 1 combo pack</div><ul className="ar-checklist">{comboContents.map(item => <li key={item.name}><Check size={16} /><span>{item.name}<strong>{item.size}</strong></span></li>)}</ul><ComboPurchase /><p className="ar-product-help">Need a hand? <Link href="/contact">Talk to our team <ArrowRight size={13} /></Link></p></div></section>
    <nav className="ar-product-tabs" aria-label="Product information"><a href="#inside">What’s Inside</a><a href="#usage">Usage & Care</a><a href="#product-faqs">FAQs</a><Link href="/shipping-info">Shipping & Returns <ArrowRight size={14} /></Link></nav>
    <section className="ar-section" id="inside"><div className="ar-section-heading"><span className="ar-eyebrow">FOUR ESSENTIALS, ALL INCLUDED</span><h2>Inside your <span className="ar-underline">combo pack.</span></h2><p>Each pack contains one of every product below.</p></div><ComboContents detailed /></section>
    <section className="ar-usage-panel" id="usage"><div><span className="ar-eyebrow">A LITTLE CARE BEFORE YOU START</span><h2>Read the label.<br />Keep it simple.</h2><p>Directions and precautions are printed on each bottle. Use every product only for its intended purpose.</p></div><ol><li><span>01</span><div><h3>Check the instructions</h3><p>Follow the label’s dilution and application directions. Check that the product is suitable for your surface.</p></div></li><li><span>02</span><div><h3>Keep products separate</h3><p>Never mix cleaning products. Use in a ventilated area and avoid contact with eyes and skin.</p></div></li><li><span>03</span><div><h3>Store with care</h3><p>Keep bottles closed and out of children’s reach. Refer to each label for storage and ingredient details.</p></div></li></ol></section>
    <section className="ar-section ar-product-faqs" id="product-faqs"><div className="ar-section-heading"><h2>Your combo, <span className="ar-underline">explained.</span></h2></div><ComboFAQs /></section>
    </div>
  </main>;
}
