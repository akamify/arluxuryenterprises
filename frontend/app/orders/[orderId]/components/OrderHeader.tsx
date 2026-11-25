"use client";

import { FiCheck, FiCopy } from "react-icons/fi";

type Props = {
  orderId: string;
  created?: string;
  copiedKey: "order" | "txn" | null;
  onCopy: (value: string, key: "order" | "txn") => void;
};

export default function OrderHeader({ orderId, created, copiedKey, onCopy }: Props) {
  return (
    <div className="flex flex-col gap-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-6">
      <div className="grid gap-1">
        <div className="text-xs font-bold uppercase tracking-[0.2em] text-[#1d7d73]">Order details</div>
        <div className="flex items-center gap-2">
          <h1 className="text-2xl font-bold tracking-tight text-[#24322b] sm:text-3xl">Order #{orderId}</h1>
          {orderId && (
            <button
              type="button"
              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded border border-slate-200 text-[var(--muted)] transition-colors hover:border-[#1d7d73] hover:bg-[#f2f8f2] hover:text-[#1d7d73]"
              onClick={() => onCopy(orderId, "order")}
              aria-label="Copy order id"
            >
              {copiedKey === "order" ? <FiCheck size={15} /> : <FiCopy size={15} />}
            </button>
          )}
        </div>
        {created && <div className="text-sm text-[var(--muted)]">Placed on {created}</div>}
      </div>
      <a href="/orders" className="btn btn-ghost w-fit px-4 py-2">
        &#8592; Back to orders
      </a>
    </div>
  );
}
