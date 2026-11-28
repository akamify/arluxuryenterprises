"use client";
import Link from "next/link";
import ComboPrice from "../components/ComboPrice";
import { ArrowLeft, ArrowRight, Package, ShoppingCart, Trash2 } from "lucide-react";
import ComboImage from "../components/ComboImage";
import { ComboQuantity, CheckoutMessage } from "../components/ComboPurchase";
import { useComboStore } from "../components/ComboStore";
import { COMBO } from "../lib/combo";

export default function CartPage() {
  const store = useComboStore();
  return <main className="ar-container ar-cart-page"><div className="ar-page-heading"><span className="ar-eyebrow">YOUR EVERYDAY ESSENTIALS</span><h1>Your cart<span className="ar-heading-count">{store.quantity} {store.quantity === 1 ? "pack" : "packs"}</span></h1><p>One combo. Four essentials. Ready for your home.</p></div>
    {store.quantity ? <div className="ar-cart-layout"><section className="ar-cart-item"><Link href="/product" className="ar-cart-photo"><ComboImage eager sizes="(max-width: 640px) 36vw, 220px" /></Link><div><span className="ar-eyebrow">AR CLEAN</span><Link href="/product"><h2>{COMBO.name}</h2></Link><p>All 4 bottles included in every pack</p><strong className="ar-cart-unit-price"><ComboPrice /> <small>per pack</small></strong><ComboQuantity value={store.quantity} onChange={store.setQuantity} disabled={store.busy} /><button className="ar-remove" disabled={store.busy} onClick={() => store.setQuantity(0)}><Trash2 size={14} /> Remove</button></div><strong className="ar-cart-line-price"><ComboPrice quantity={store.quantity} /></strong></section><aside className="ar-cart-summary"><h2>Order summary</h2><div><span>Combo packs</span><span>{store.quantity} × <ComboPrice /></span></div><div className="ar-cart-subtotal"><span>Subtotal</span><strong><ComboPrice quantity={store.quantity} /></strong></div><p>Delivery details and applicable charges are confirmed during checkout.</p><button className="ar-button ar-button-yellow" disabled={store.busy} onClick={() => void store.checkout(store.quantity)}>{store.busy ? "Checking availability…" : "Proceed to Checkout"}<ArrowRight size={18} /></button><CheckoutMessage /><span className="ar-cart-pack-note"><Package size={16} /> Four essentials in every pack</span></aside></div> : <section className="ar-empty-state"><span><ShoppingCart size={42} strokeWidth={1.3} /></span><h2>A little care starts here.</h2><p>Your cart is empty. Discover the complete AR CLEAN combo.</p><Link href="/product" className="ar-button ar-button-yellow">Explore the Combo <ArrowRight size={18} /></Link></section>}
    <Link href="/product" className="ar-text-link ar-cart-back"><ArrowLeft size={16} /> Continue shopping</Link>
  </main>;
}
