"use client";

import { CheckCircle2, Cuboid, ShoppingBag } from "lucide-react";
import Link from "next/link";

const formatOrderId = (value?: string) => {
  if (!value) return "";
  if (/^\d+$/.test(value)) return value.padStart(6, "0");
  return value;
};

export default function OrderSuccessClient({
  orderIdRaw = "",
  paymentMethod = "RAZORPAY",
}: {
  orderIdRaw?: string;
  paymentMethod?: "RAZORPAY" | "COD";
}) {
  const orderId = formatOrderId(orderIdRaw);
  const orderHref = orderIdRaw ? `/orders/${orderIdRaw}` : "/orders";
  const isCod = paymentMethod === "COD";

  return (
    <main className="flex min-h-[calc(100vh-2rem)] items-center justify-center bg-[#f0f6ff] px-4 py-10 text-[#0b234b] sm:px-6">
      <div className="w-full max-w-xl overflow-hidden rounded-3xl border border-[#dce5f0] bg-white text-center shadow-[0_24px_80px_rgba(23,63,50,0.12)]">
        <div className="bg-[#0b234b] px-6 py-8 text-white sm:px-10">
          <div className="mx-auto grid h-36 w-36 place-items-center rounded-full bg-white/10 sm:h-44 sm:w-44">
            <CheckCircle2 size={68} strokeWidth={1.3} aria-hidden="true" />
          </div>
          <div className="mt-5 text-xs font-bold uppercase tracking-[0.22em] text-[#ffcc00]">
            {isCod ? "COD order placed" : "Payment confirmed"}
          </div>
        </div>

        <div className="grid gap-4 px-6 py-8 sm:px-10">
          <div className="text-2xl font-bold tracking-tight sm:text-3xl">Order placed successfully</div>
          <p className="text-sm leading-6 text-[var(--muted)]">
            {isCod
              ? "Thank you for your order. Please pay cash at delivery."
              : "Thank you for your order. Your payment has been confirmed."}
          </p>
          {orderId ? (
            <div className="rounded-xl border border-[#eadfbf] bg-[#f0f6ff] px-4 py-3 text-sm">
              <span className="text-[var(--muted)]">Order ID</span>{" "}
              <span className="font-bold text-[#0b234b]">#{orderId}</span>
            </div>
          ) : null}
          <div className="grid gap-3 pt-2 sm:grid-cols-2">
            <Link href="/" className="btn btn-primary">
              <ShoppingBag /> Continue Shopping
            </Link>
            <Link href={orderHref} className="btn btn-ghost">
              <Cuboid /> View Order
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
