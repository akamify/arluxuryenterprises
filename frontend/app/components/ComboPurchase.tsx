"use client";

import Link from "next/link";
import ComboPrice from "./ComboPrice";
import { useState } from "react";
import { ArrowRight, Check, Minus, Plus, ShoppingCart, Zap } from "lucide-react";
import { COMBO } from "../lib/combo";
import { useComboStore } from "./ComboStore";

export function ComboQuantity({ value, onChange, disabled = false }: { value: number; onChange: (quantity: number) => void; disabled?: boolean }) {
  return <div className="ar-quantity" role="group" aria-label="Number of complete combo packs">
    <button type="button" aria-label="Decrease packs" disabled={disabled || value <= 1} onClick={() => onChange(value - 1)}><Minus size={16} /></button>
    <output aria-live="polite">{value}</output>
    <button type="button" aria-label="Increase packs" disabled={disabled || value >= COMBO.maxQuantity} onClick={() => onChange(value + 1)}><Plus size={16} /></button>
  </div>;
}

export function CheckoutMessage() {
  const { error } = useComboStore();
  return error ? <div className="ar-notice" role="alert">{error} <Link href="/contact">Contact support <ArrowRight size={13} /></Link></div> : null;
}

export default function ComboPurchase() {
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  const store = useComboStore();

  return <div className="ar-purchase">
    <div className="ar-purchase-price"><span>Complete combo pack</span><strong><ComboPrice /></strong><small>4 products in every pack</small></div>
    <div className="ar-purchase-quantity"><label>Number of packs</label><ComboQuantity value={quantity} onChange={value => { setQuantity(value); setAdded(false); }} disabled={store.busy} /></div>
    <button className="ar-button ar-button-yellow" disabled={store.busy || store.quantity >= COMBO.maxQuantity} onClick={() => { store.add(quantity); setAdded(true); }}>{added ? <Check size={19} /> : <ShoppingCart size={19} />}{added ? "Added to Cart" : "Add to Cart"}</button>
    <button className="ar-button ar-button-navy" disabled={store.busy} onClick={() => { setAdded(false); void store.checkout(quantity); }}><Zap size={18} />{store.busy ? "Checking availability…" : <>Buy Now · <ComboPrice quantity={quantity} /></>}</button>
    {added && <p className="ar-added" role="status">Your cart has {store.quantity} {store.quantity === 1 ? "pack" : "packs"}. <Link href="/cart">View cart <ArrowRight size={13} /></Link></p>}
    <CheckoutMessage />
    <p className="ar-fine-print">Delivery details and applicable charges are confirmed during checkout.</p>
  </div>;
}
