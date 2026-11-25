"use client";

import { Cuboid, ShoppingBag } from "lucide-react";
import Link from "next/link";
import LottieAnimation from "../components/LottieAnimation";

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
    <main className="flex min-h-[calc(100vh-2rem)] items-center justify-center bg-[#f2f5f0] px-4 py-10 text-[#24322b] sm:px-6">
      <div className="w-full max-w-xl overflow-hidden rounded-3xl border border-[#dce6dc] bg-white text-center shadow-[0_24px_80px_rgba(23,63,50,0.12)]">
        <div className="bg-[#173f32] px-6 py-8 text-white sm:px-10">
          <div className="mx-auto grid h-36 w-36 place-items-center rounded-full bg-white/10 sm:h-44 sm:w-44">
            <LottieAnimation
              src="/lottie/order-success.json"
              label="Order success animation"
              className="h-full w-full"
              loop
              color="#fff"
            />
          </div>
          <div className="mt-5 text-xs font-bold uppercase tracking-[0.22em] text-[#d9b86c]">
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
            <div className="rounded-xl border border-[#eadfbf] bg-[#f7f4e9] px-4 py-3 text-sm">
              <span className="text-[var(--muted)]">Order ID</span>{" "}
              <span className="font-bold text-[#173f32]">#{orderId}</span>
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
