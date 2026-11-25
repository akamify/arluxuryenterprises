import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import ComboImage from "../components/ComboImage";
import { COMBO } from "../lib/combo";
export const metadata: Metadata = { title: "About Us", description: "Meet AR CLEAN by A R Luxury Enterprises. Four everyday cleaning essentials in one simple combo." };
export default function AboutPage() {
  return <main className="ar-container ar-info-page"><div className="ar-page-heading"><span className="ar-eyebrow">AR CLEAN · A R LUXURY ENTERPRISES</span><h1>A cleaner home,<br />made simple.</h1><p>Everyday cleaning starts with having the right essentials together.</p></div><div className="ar-info-grid"><div className="ar-info-card"><h2>One everyday combo.</h2><p>AR CLEAN brings together four home cleaning essentials: Cleaning Concentrate, Glass Cleaner, Dish Wash Liquid and Toilet Cleaner.</p><p>Our {COMBO.price === 299 ? "₹299" : ""} combo includes one of each bottle, so you can shop for your kitchen, glass, bathroom and general cleaning needs in one place.</p><p>Clear product details, original packaging images and instructions on every bottle help you choose and use your pack with care.</p><Link href="/product" className="ar-button ar-button-yellow">Meet Your Combo <ArrowRight size={18} /></Link></div><div className="ar-info-image"><ComboImage eager /></div></div><div className="ar-info-callout"><div><h2>Questions before you order?</h2><p>We’re here to help with product details and your order.</p></div><Link href="/contact" className="ar-button ar-button-navy">Contact Us <ArrowRight size={18} /></Link></div></main>;
}
