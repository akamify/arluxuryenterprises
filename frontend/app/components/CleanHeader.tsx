"use client";

import Link from "next/link";
import ComboPrice from "./ComboPrice";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, ArrowUpRight, ChevronRight, Headphones, Menu, Package, ShoppingCart, UserRound, X } from "lucide-react";
import { COMBO } from "../lib/combo";
import { useComboStore } from "./ComboStore";

export function CleanBrand({ onNavigate }: { onNavigate?: () => void } = {}) {
  return <Link href="/" className="ar-brand" aria-label="AR CLEAN home" onClick={onNavigate}>
    <span className="ar-brand-mark" aria-hidden="true">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/images/ar-clean-logo-96.webp" srcSet="/images/ar-clean-logo-96.webp 1x, /images/ar-clean-logo-192.webp 2x" width="96" height="96" alt="" />
    </span><span>AR CLEAN<small>EVERYDAY ESSENTIALS</small></span>
  </Link>;
}

const links = [
  { href: "/", label: "Home" },
  { href: "/product", label: "Combo Pack" },
  { href: "/#use-cases", label: "Use Cases" },
  { href: "/about", label: "About Us" },
  { href: "/faqs", label: "FAQs" },
  { href: "/contact", label: "Contact" },
];

export default function CleanHeader() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const { quantity } = useComboStore();

  const closeMenu = () => dialog.current?.close();
  const openMenu = () => {
    if (!dialog.current || dialog.current.open) return;
    dialog.current.showModal();
    setMenuOpen(true);
    closeButton.current?.focus({ preventScroll: true });
  };

  useEffect(() => {
    if (!menuOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = previous; };
  }, [menuOpen]);

  useEffect(() => { if (dialog.current?.open) dialog.current.close(); }, [pathname]);
  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 1025px)");
    const onResize = () => { if (desktop.matches && dialog.current?.open) dialog.current.close(); };
    desktop.addEventListener("change", onResize);
    return () => desktop.removeEventListener("change", onResize);
  }, []);

  return <>
    <div className="ar-announcement"><div className="ar-container ar-announcement-inner">
      <span><Package size={14} aria-hidden="true" /> Four everyday essentials. <strong>One <ComboPrice /> combo.</strong></span>
      <Link href="/orders">Track your order <ArrowUpRight size={12} /></Link>
    </div></div>
    <header className="ar-header"><div className="ar-container ar-header-inner">
      <CleanBrand />
      <nav className="ar-navigation" aria-label="Main navigation">
        {links.map(({ href, label }) => <Link href={href} key={href} aria-current={pathname === href ? "page" : undefined}>{label}</Link>)}
      </nav>
      <div className="ar-header-actions">
        <Link href="/profile" className="ar-account-link ar-icon-button" aria-label="My account" title="My account"><UserRound size={21} /><span className="ar-action-label">Account</span></Link>
        <Link href="/cart" className="ar-cart-link ar-icon-button" aria-label={`Cart, ${quantity} combo packs`}><ShoppingCart size={21} /><span className="ar-action-label">Cart</span><span className="ar-cart-count">{quantity}</span></Link>
        <button ref={menuButton} className="ar-icon-button ar-menu-button" type="button" aria-label="Open navigation menu" aria-expanded={menuOpen} aria-controls="mobile-navigation" onClick={openMenu}><Menu size={23} /></button>
      </div>
    </div></header>
    <dialog ref={dialog} id="mobile-navigation" className="ar-mobile-menu" aria-labelledby="mobile-navigation-title"
      onClose={() => { setMenuOpen(false); menuButton.current?.focus({ preventScroll: true }); }}
      onClick={event => {
        if (event.target !== event.currentTarget) return;
        const rect = event.currentTarget.getBoundingClientRect();
        if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) closeMenu();
      }}>
      <div className="ar-mobile-menu-head"><CleanBrand onNavigate={closeMenu} /><button ref={closeButton} className="ar-icon-button" onClick={closeMenu} aria-label="Close navigation menu"><X size={23} /></button></div>
      <div className="ar-mobile-menu-content">
        <div className="ar-mobile-menu-heading"><span id="mobile-navigation-title">A cleaner everyday.</span><span>EXPLORE AR CLEAN</span></div>
        <nav className="ar-mobile-links" aria-label="Mobile navigation">{links.map(({ href, label }, index) => <Link key={href} href={href} onClick={closeMenu} aria-current={pathname === href ? "page" : undefined}><span className="ar-mobile-link-index">0{index + 1}</span><span>{label}</span><ChevronRight size={18} /></Link>)}</nav>
        <Link href="/product" className="ar-mobile-combo" onClick={closeMenu}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={COMBO.thumbnail} alt="AR CLEAN four-product combo pack" width={90} height={90} />
          <span><small>FOUR ESSENTIALS. ONE PACK.</small><strong>Meet your everyday combo.</strong><b><ComboPrice /> <ArrowRight size={17} /></b></span>
        </Link>
        <div className="ar-mobile-quick-links"><Link href="/profile" onClick={closeMenu}><UserRound size={18} /> My Account</Link><Link href="/orders" onClick={closeMenu}><Package size={18} /> My Orders</Link></div>
      </div>
      <Link href="/contact" className="ar-mobile-menu-help" onClick={closeMenu}><span><Headphones size={20} /></span><span><strong>Need a hand?</strong><small>Our team is here to help.</small></span><ArrowUpRight size={18} /></Link>
    </dialog>
  </>;
}
