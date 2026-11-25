"use client";

import { CreditCard, RotateCcw, ShoppingBag } from "lucide-react";
import Link from "next/link";
import LottieAnimation from "../components/LottieAnimation";

const formatOrderId = (value?: string) => {
  if (!value) return "";
  if (/^\d+$/.test(value)) return value.padStart(6, "0");
  return value;
};

export default function OrderFailedClient({
  orderIdRaw = "",
  reason = "",
}: {
  orderIdRaw?: string;
  reason?: string;
}) {
  const orderId = formatOrderId(orderIdRaw);

  return (
    <main className="flex min-h-[calc(100vh-2rem)] items-center justify-center bg-[#faf4f2] px-4 py-10 text-[#24322b] sm:px-6">
      <div className="w-full max-w-xl overflow-hidden rounded-3xl border border-[#edd8d1] bg-white text-center shadow-[0_24px_80px_rgba(125,47,35,0.10)]">
        <div className="bg-[#7d2f23] px-6 py-8 text-white sm:px-10">
          <div className="mx-auto grid h-32 w-32 place-items-center rounded-full bg-white/10 sm:h-40 sm:w-40">
            <LottieAnimation
              src="/lottie/order-failed.json"
              label="Order failed animation"
              className="h-full w-full"
              loop
              color="#dc2626"
            />
          </div>
          <div className="mt-5 text-xs font-bold uppercase tracking-[0.22em] text-[#ffd8ca]">Action needed</div>
        </div>

        <div className="grid gap-4 px-6 py-8 sm:px-10">
          <div className="text-2xl font-bold tracking-tight sm:text-3xl">Payment was not completed</div>

          <p className="text-sm leading-6 text-[var(--muted)]">
            Your order was not confirmed because the payment did not complete.
          </p>

          {orderId ? (
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm">
              <span className="text-[var(--muted)]">Reference ID</span>{" "}
              <span className="font-bold text-[#24322b]">#{orderId}</span>
            </div>
          ) : null}

          {reason ? (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-left text-sm font-semibold leading-5 text-red-700">
              {reason}
            </div>
          ) : null}

          <div className="grid gap-3 pt-2">
            <Link href="/checkout" className="btn btn-primary">
              <RotateCcw /> Try Again
            </Link>
            <Link href="/support" className="btn btn-ghost">
              <CreditCard /> Payment Help
            </Link>
            <Link href="/" className="btn btn-ghost">
              <ShoppingBag /> Continue Shopping
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
