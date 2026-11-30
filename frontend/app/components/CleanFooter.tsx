import Link from "next/link";
import ComboPrice from "./ComboPrice";
import { ArrowRight, ArrowUp, Headphones, Package } from "lucide-react";
import { CleanBrand } from "./CleanHeader";

const shopLinks = [
  { href: "/product", label: "The Combo Pack" },
  { href: "/product#inside", label: "What's Inside" },
  { href: "/product#usage", label: "Usage & Care" },
  { href: "/about", label: "Our Story" },
  { href: "/hiring", label: "Careers" },
];
const helpLinks = [
  { href: "/faqs", label: "Common Questions" },
  { href: "/orders", label: "Track Your Order" },
  { href: "/shipping-info", label: "Shipping Information" },
  { href: "/return-policy", label: "Returns & Replacements" },
  { href: "/refund-policy", label: "Refund Policy" },
];

export default function CleanFooter() {
  return <footer className="ar-footer" aria-label="AR CLEAN footer">
    <div className="ar-container">
      <section className="ar-footer-invite" aria-labelledby="footer-invite-title">
        <div className="ar-footer-invite-copy">
          <span className="ar-footer-kicker"><span /> A LITTLE CARE. EVERY DAY.</span>
          <h2 id="footer-invite-title">Your home essentials.<br /><span>One simple combo.</span></h2>
          <p>Four everyday cleaning essentials, thoughtfully brought together.</p>
        </div>
        <div className="ar-footer-invite-action">
          <div className="ar-footer-price"><span>THE COMPLETE PACK</span><strong><ComboPrice /></strong><small>4 essentials included</small></div>
          <Link href="/product" className="ar-button ar-button-navy">Meet Your Combo <ArrowRight size={18} /></Link>
        </div>
      </section>

      <div className="ar-footer-grid">
        <div className="ar-footer-brand">
          <CleanBrand />
          <p>A cleaner home, made simple.<br />Everyday essentials for the spaces<br className="ar-footer-desktop-break" /> you live in.</p>
          <span className="ar-footer-pack-pill"><Package size={15} /> Four products. One pack.</span>
          <Link href="/about" className="ar-footer-story">Get to know AR CLEAN <ArrowRight size={14} /></Link>
        </div>
        <nav className="ar-footer-nav" aria-labelledby="footer-shop-title">
          <h2 id="footer-shop-title">Discover</h2>
          {shopLinks.map(link => <Link href={link.href} key={link.href}>{link.label}</Link>)}
        </nav>
        <nav className="ar-footer-nav" aria-labelledby="footer-help-title">
          <h2 id="footer-help-title">Here to Help</h2>
          {helpLinks.map(link => <Link href={link.href} key={link.href}>{link.label}</Link>)}
        </nav>
        <section className="ar-footer-support" aria-labelledby="footer-support-title">
          <div className="ar-footer-support-heading"><span className="ar-footer-support-icon"><Headphones size={23} strokeWidth={1.6} /></span><span>CUSTOMER CARE</span></div>
          <h2 id="footer-support-title">A question? <br />Let's talk.</h2>
          <p>From product details to your order, <br />we're here to help you find an answer.</p>
          <Link href="/contact" className="ar-footer-support-link">Talk to Our Team <ArrowRight size={17} /></Link>
          <Link href="/support" className="ar-footer-support-more">Visit the help centre <ArrowRight size={13} /></Link>
        </section>
      </div>

      <div className="ar-footer-bottom">
        <div className="ar-footer-copyright"><span>© {new Date().getFullYear()} AR CLEAN. All rights reserved.</span><small>By A R Luxury Enterprises</small></div>
        <nav aria-label="Legal information"><Link href="/privacy-policy">Privacy Policy</Link><Link href="/terms-and-conditions">Terms & Conditions</Link></nav>
        <a className="ar-footer-top" href="#page-content">Back to top <span><ArrowUp size={16} /></span></a>
      </div>
    </div>
  </footer>;
}
