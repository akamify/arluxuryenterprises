"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Menu, Package, ShoppingCart, UserRound, X } from "lucide-react";
import { COMBO } from "../lib/combo";
import { useComboStore } from "./ComboStore";

export function CleanBrand() {
  return <Link href="/" className="ar-brand" aria-label="AR CLEAN home">
    <span className="ar-brand-mark" aria-hidden="true">
      {/* Use the original crest directly from the supplied artwork. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={COMBO.thumbnail} width="480" height="480" alt="" />
    </span><span>AR CLEAN<small>EVERYDAY ESSENTIALS</small></span>
  </Link>;
}

const links = [{ href: "/", label: "Home" }, { href: "/product", label: "Combo Pack" }, { href: "/about", label: "About Us" }, { href: "/faqs", label: "FAQs" }, { href: "/contact", label: "Contact" }];

export default function CleanHeader() {
  const pathname = usePathname();
  const [openPath, setOpenPath] = useState<string | null>(null);
  const { quantity } = useComboStore();
  const open = openPath === pathname;
  return <>
    <div className="ar-announcement"><Package size={14} /><span>4 cleaning essentials. One complete combo.</span><span className="ar-announcement-price">Just ₹299</span></div>
    <header className="ar-header"><div className="ar-container ar-header-inner">
      <CleanBrand />
      <nav id="store-navigation" aria-label="Main navigation" className={open ? "ar-navigation is-open" : "ar-navigation"}>
        {links.map(({ href, label }) => <Link href={href} key={href} aria-current={pathname === href ? "page" : undefined} onClick={() => setOpenPath(null)}>{label}</Link>)}
      </nav>
      <div className="ar-header-actions">
        <Link href="/profile" className="ar-icon-button" aria-label="My account"><UserRound size={22} /></Link>
        <Link href="/cart" className="ar-icon-button ar-cart-link" aria-label={`Cart, ${quantity} combo packs`}><ShoppingCart size={23} /><span>{quantity}</span></Link>
        <button className="ar-icon-button ar-menu-button" type="button" aria-label={open ? "Close navigation" : "Open navigation"} aria-expanded={open} aria-controls="store-navigation" onClick={() => setOpenPath(open ? null : pathname)}>{open ? <X size={23} /> : <Menu size={23} />}</button>
      </div>
    </div></header>
  </>;
}
