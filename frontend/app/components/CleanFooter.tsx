import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { CleanBrand } from "./CleanHeader";

export default function CleanFooter() {
  return <footer className="ar-footer"><div className="ar-container ar-footer-grid">
    <div className="ar-footer-brand"><CleanBrand /><p>Four everyday essentials.<br />One simple cleaning routine.</p><span>A R Luxury Enterprises</span></div>
    <div><h2>The Combo</h2><Link href="/product">Shop Combo Pack</Link><Link href="/product#inside">What’s Inside</Link><Link href="/product#usage">Product Guidance</Link><Link href="/cart">Your Cart</Link></div>
    <div><h2>Here to Help</h2><Link href="/faqs">FAQs</Link><Link href="/orders">Track Your Order</Link><Link href="/shipping-info">Shipping Information</Link><Link href="/return-policy">Returns & Replacements</Link><Link href="/refund-policy">Refund Policy</Link></div>
    <div><h2>AR CLEAN</h2><Link href="/about">About Us</Link><Link href="/contact">Contact Us</Link><Link href="/support">Customer Support</Link><p className="ar-footer-help">A question about your pack or order?</p><Link className="ar-footer-contact" href="/contact">Get in touch <ArrowRight size={15} /></Link></div>
  </div><div className="ar-container ar-footer-bottom"><span>© {new Date().getFullYear()} AR CLEAN. All rights reserved.</span><div><Link href="/privacy-policy">Privacy Policy</Link><Link href="/terms-and-conditions">Terms & Conditions</Link></div></div></footer>;
}
