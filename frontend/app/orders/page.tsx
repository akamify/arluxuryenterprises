"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import OrdersSection from "../profile/components/OrdersSection";
import { getUserEmail, getUserToken } from "../utils/auth";

export default function OrdersPage() {
  const router = useRouter();
  const pathname = usePathname();
  const [authReady, setAuthReady] = useState(false);
  const [userEmail, setUserEmail] = useState("");

  useEffect(() => {
    const next = pathname || "/orders";
    const maxAttempts = 15;
    let attempts = 0;

    const tryAuth = () => {
      const token = getUserToken();
      if (!token) return false;
      const email = getUserEmail();
      if (email) setUserEmail(email);
      setAuthReady(true);
      return true;
    };

    if (tryAuth()) return;

    const intervalId = window.setInterval(() => {
      attempts += 1;
      if (tryAuth()) {
        window.clearInterval(intervalId);
        return;
      }
      if (attempts >= maxAttempts) {
        window.clearInterval(intervalId);
        router.replace(`/login?next=${encodeURIComponent(next)}`);
      }
    }, 100);

    const handleAuth = () => {
      if (tryAuth()) {
        window.clearInterval(intervalId);
      }
    };

    window.addEventListener("auth:changed", handleAuth as EventListener);
    window.addEventListener("storage", handleAuth as EventListener);

    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener("auth:changed", handleAuth as EventListener);
      window.removeEventListener("storage", handleAuth as EventListener);
    };
  }, []);

  if (!authReady) {
    return (
      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid gap-6">
          <div className="grid gap-3">
            <div className="h-3 w-20 animate-pulse rounded-full bg-slate-200" />
            <div className="h-9 w-48 animate-pulse rounded-lg bg-slate-200" />
            <div className="h-4 w-72 max-w-full animate-pulse rounded bg-slate-100" />
          </div>
          <div className="grid gap-4">
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div className="flex items-center justify-between gap-4">
                  <div className="h-4 w-36 animate-pulse rounded bg-slate-200" />
                  <div className="h-4 w-24 animate-pulse rounded bg-slate-100" />
                </div>
                <div className="h-3 w-56 animate-pulse rounded bg-slate-100" />
                <div className="h-8 w-24 animate-pulse rounded-lg bg-slate-100" />
              </div>
            ))}
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 md:py-10 lg:px-8">
      <div className="mb-8 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#1d7d73]">Account</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#24322b] sm:text-4xl">Your orders</h1>
          <p className="mt-2 max-w-xl text-sm leading-6 text-[var(--muted)]">
            Follow every purchase from confirmation to delivery.
          </p>
        </div>
        <div className="rounded-full border border-[#dce6dc] bg-[#f7f4e9] px-4 py-2 text-xs font-bold text-[#173f32]">
          Signed in as {userEmail}
        </div>
      </div>
      <OrdersSection email={userEmail} />
    </main>
  );
}
