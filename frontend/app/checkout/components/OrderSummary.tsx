"use client";

import { COMBO } from "../../lib/combo";

type CartItem = {
  product_id?: number | string;
  title?: string;
  qty?: number;
  quantity?: number;
  price?: number;
  mrp?: number;
  image?: string;
  color?: string;
  size?: string;
};

type Props = {
  items: CartItem[];
  onPay: () => void;
  paying: boolean;
  disabled?: boolean;
  paymentMethod: "RAZORPAY" | "COD";
  onPaymentMethodChange: (value: "RAZORPAY" | "COD") => void;
  promo?: {
    code: string;
    discountAmount: number;
    message?: string;
  } | null;
  promoCode: string;
  promoMessage: string;
  promoLoading: boolean;
  onPromoCodeChange: (value: string) => void;
  onApplyPromo: () => void;
  onRemovePromo: () => void;
};

const toNum = (v: unknown) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};

export default function OrderSummary({
  items,
  onPay,
  paying,
  disabled,
  paymentMethod,
  onPaymentMethodChange,
  promo,
  promoCode,
  promoMessage,
  promoLoading,
  onPromoCodeChange,
  onApplyPromo,
  onRemovePromo,
}: Props) {
  const subtotal = items.reduce((sum, i) => sum + toNum(i.price) * toNum(i.qty || i.quantity || 1), 0);
  const mrpTotal = items.reduce((sum, i) => sum + toNum(i.mrp || i.price) * toNum(i.qty || i.quantity || 1), 0);
  const savings = Math.max(mrpTotal - subtotal, 0);
  const promoDiscount = Number(promo?.discountAmount || 0);
  const payable = Math.max(subtotal - promoDiscount, 0);

  return (
    <div className="grid gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div>
        <div className="text-xs font-bold uppercase tracking-[0.18em] text-[#0b234b]">Checkout</div>
        <div className="mt-1 text-lg font-bold text-[#0b234b]">Order summary</div>
      </div>
      {items.map((item, index) => <div className="ar-order-item-preview" key={String(item.product_id) + "-" + index}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={COMBO.thumbnail} width={70} height={70} alt="AR CLEAN original combo pack" />
        <div><strong>{COMBO.name}</strong><span>{item.qty || item.quantity || 1} complete pack(s) - 4 products in each</span></div>
      </div>)}
      <div className="grid gap-2 text-sm">
        <div className="flex items-center justify-between text-[var(--muted)]">
          <span>MRP</span>
          <span>{"\u20B9"}{mrpTotal.toFixed(0)}</span>
        </div>
        {savings > 0 && <div className="flex items-center justify-between text-sm">
          <span>Discount</span>
          <span className="text-green-700">- ₹{(mrpTotal - subtotal).toLocaleString("en-IN")}</span>
        </div>}
        <div className="flex items-center justify-between">
          <span>Subtotal</span>
          <span>{"\u20B9"}{subtotal.toFixed(0)}</span>
        </div>
        {promo ? (
          <div className="flex items-center justify-between text-green-700">
            <span>Promo {promo.code}</span>
            <span>- {"\u20B9"}{promoDiscount.toFixed(0)}</span>
          </div>
        ) : null}
        <div className="flex items-center justify-between border-t border-slate-100 pt-3 font-bold text-[#0b234b]">
          <span>Total</span>
          <span>{"\u20B9"}{payable.toFixed(0)}</span>
        </div>
      </div>
      <div className="grid gap-2 rounded-xl border border-[#dce5f0] bg-[#f0f6ff] p-3">
        <div className="flex items-center gap-2">
          <input
            className="min-w-0 flex-1 rounded-lg border border-[#dce5f0] bg-white px-3 py-2 text-sm uppercase outline-none focus:border-[#0b234b]"
            placeholder="Promo code"
            value={promoCode}
            onChange={(event) => onPromoCodeChange(event.target.value)}
          />
          <button
            type="button"
            className="rounded-[5px] bg-black px-3 py-2 text-xs font-semibold text-white disabled:opacity-50"
            disabled={promoLoading}
            onClick={onApplyPromo}
          >
            {promoLoading ? "Checking" : "Apply"}
          </button>
        </div>
        {promo ? (
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-green-700">
              {promo.code} applied: - {"\u20B9"}{promoDiscount.toFixed(0)}
            </span>
            <button className="font-semibold text-red-600" type="button" onClick={onRemovePromo}>
              Remove
            </button>
          </div>
        ) : null}
        {promoMessage ? <p className="text-xs font-medium text-[var(--muted)]">{promoMessage}</p> : null}
      </div>
      <div className="grid gap-2">
        <div className="text-xs font-bold uppercase tracking-[0.16em] text-[#0b234b]">
          Payment method
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          {[
            { value: "RAZORPAY" as const, title: "Online Payment", desc: "Pay securely now" },
            { value: "COD" as const, title: "Cash on Delivery", desc: "Pay when delivered" },
          ].map((option) => {
            const selected = paymentMethod === option.value;
            return (
              <button
                key={option.value}
                type="button"
                className={`rounded-xl border px-3 py-3 text-left transition ${
                  selected
                    ? "border-[#0b234b] bg-[#f0f6ff] text-[#0b234b]"
                    : "border-slate-200 bg-white text-slate-700 hover:border-[#0b234b]/50"
                }`}
                onClick={() => onPaymentMethodChange(option.value)}
              >
                <span className="block text-sm font-bold">{option.title}</span>
                <span className="mt-0.5 block text-xs text-[var(--muted)]">{option.desc}</span>
              </button>
            );
          })}
        </div>
      </div>
      <button
        type="button"
        className="btn btn-primary w-full"
        onClick={onPay}
        disabled={disabled || paying}
      >
        {paying ? "Processing..." : paymentMethod === "COD" ? "Place COD Order" : "Pay Now"}
      </button>
      <p className="text-[11px] text-[var(--muted)]">
        {paymentMethod === "COD" ? (
          "Cash is collected at delivery after order confirmation."
        ) : (
          <>
            Secure payments powered by <b>Razorpay</b>
          </>
        )}
      </p>
    </div>
  );
}
