"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { getUserEmail, getUserToken, handleAuthExpiredResponse } from "../../utils/auth";

const API_BASE = "/api/user";

type OrderItem = {
  product_id?: number;
  quantity?: number;
  price?: number;
  product?: {
    title?: string;
    name?: string;
  };
};

type Order = {
  _id?: string;
  order_id?: number;
  status?: string;
  payment_status?: string;
  items?: OrderItem[];
  amount?: number;
  currency?: string;
  createdAt?: string;
};

type Props = {
  email?: string;
};

const formatMoney = (value: number) => {
  if (!Number.isFinite(value)) return "₹ 0";
  return `₹ ${Math.round(value)}`;
};

const formatOrderId = (orderId?: number | string) => {
  if (orderId === undefined || orderId === null) return "-";
  const raw = String(orderId);
  if (/^\d+$/.test(raw)) return raw.padStart(6, "0");
  return raw;
};

const formatStatus = (value?: string) => {
  if (!value) return "Pending";
  return value
    .toString()
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
};

const errorMessage = (error: unknown, fallback: string) =>
  error instanceof Error ? error.message : fallback;

export default function OrdersSection({ email }: Props) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const activeEmail = useMemo(() => {
    const normalized = (email || "").trim();
    return normalized || getUserEmail();
  }, [email]);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    const load = async () => {
      setLoading(true);
      setError("");
      try {
        if (!activeEmail) {
          if (active) setOrders([]);
          return;
        }
        const res = await fetch(`${API_BASE}/get-orders`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-user-token": getUserToken(),
          },
          body: JSON.stringify({ email: activeEmail }),
          signal: controller.signal,
        });
        const data = await res.json();
        if (handleAuthExpiredResponse(res, data)) return;
        if (!res.ok || !data.status) throw new Error(data.message || "Failed to load orders");
        if (active) setOrders(Array.isArray(data.orders) ? data.orders : []);
      } catch (err: unknown) {
        if (!active || (err instanceof DOMException && err.name === "AbortError")) return;
        setError(errorMessage(err, "Unable to load orders right now."));
      } finally {
        if (active) setLoading(false);
      }
    };

    load();

    return () => {
      active = false;
      controller.abort();
    };
  }, [activeEmail]);

  if (loading) {
    return (
      <div className="grid gap-4">
        {[1, 2, 3].map((id) => (
          <div
            key={id}
            className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm animate-pulse"
          >
            <div className="flex items-center justify-between">
              <div className="h-3 w-32 bg-black/10 rounded" />
              <div className="h-3 w-20 bg-black/10 rounded" />
            </div>
            <div className="h-3 w-48 bg-black/10 rounded" />
            <div className="flex items-center gap-2">
              <div className="h-3 w-16 bg-black/10 rounded" />
              <div className="h-7 w-16 bg-black/10 rounded" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (error) {
    return <div className="rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">{error}</div>;
  }

  if (!orders.length) {
    return (
      <div className="grid gap-4 rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#f7f4e9] text-2xl">&#128230;</div>
        <div className="text-xl font-bold text-[#24322b]">No orders yet</div>
        <div className="text-sm text-[var(--muted)]">
          Your order history will appear here once you place an order.
        </div>
        <div>
          <Link href="/collections/all" className="btn btn-ghost px-4 py-2">
            Continue shopping
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-4">
      {orders.map((order) => {
        const items = order.items || [];
        const totalQty = items.reduce((sum, it) => sum + (Number(it.quantity) || 0), 0) || 0;
        const totalPrice = items.reduce(
          (sum, it) => sum + (Number(it.price) || 0) * (Number(it.quantity) || 0),
          0
        );
        const firstItem = items[0];
        const title = firstItem?.product?.title || firstItem?.product?.name || "Product";
        const extraCount = totalQty > 1 ? totalQty - 1 : 0;
        const line = `${title} x ${firstItem?.quantity || 1}${extraCount ? ` +${extraCount} more` : ""}`;

        const orderKey = order.order_id || order._id;
        const status = formatStatus(order.status);
        const statusKey = String(order.status || "pending").toLowerCase();
        const statusClass = statusKey.includes("cancel")
          ? "bg-red-50 text-red-700 border-red-200"
          : statusKey.includes("deliver")
            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
            : "bg-[#f7f4e9] text-[#8a6b22] border-[#eadfbf]";
        const placedOn = order.createdAt ? new Date(order.createdAt).toLocaleDateString() : "Date unavailable";
        const card = (
          <div className="grid gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:border-[#b8cdbd] hover:shadow-md sm:p-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <div className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--muted)]">Order</div>
                <div className="mt-1 text-lg font-bold text-[#24322b]">#{formatOrderId(order.order_id || order._id)}</div>
              </div>
              <span className={`w-fit rounded-full border px-3 py-1 text-xs font-bold ${statusClass}`}>{status}</span>
            </div>
            <div className="grid gap-3 border-y border-slate-100 py-4 sm:grid-cols-[1fr_auto] sm:items-center">
              <div>
                <div className="text-sm font-semibold text-[#24322b]">{line}</div>
                <div className="mt-1 text-xs text-[var(--muted)]">Placed on {placedOn}</div>
              </div>
              <div className="text-left sm:text-right">
                <div className="text-xs text-[var(--muted)]">Total</div>
                <div className="text-lg font-bold text-[#173f32]">{formatMoney(totalPrice || order.amount || 0)}</div>
              </div>
            </div>
            <div className="flex items-center justify-between text-xs font-bold text-[#1d7d73]">
              <span>{totalQty} item{totalQty === 1 ? "" : "s"}</span>
              <span>View order details &#8594;</span>
            </div>
          </div>
        );

        return (
          <div key={order._id || order.order_id}>
            {orderKey ? (
              <a href={`/orders/${orderKey}`} className="block">
                {card}
              </a>
            ) : (
              card
            )}
          </div>
        );
      })}
    </div>
  );
}
