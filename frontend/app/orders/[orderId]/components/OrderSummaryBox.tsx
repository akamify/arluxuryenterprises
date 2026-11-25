"use client";

type Props = {
  totalQty: number;
  totalPrice: number;
  orderAmount: number;
  formatMoney: (value: number) => string;
};

export default function OrderSummaryBox({ totalQty, totalPrice, orderAmount, formatMoney }: Props) {
  const displayTotal = totalPrice || orderAmount || 0;
  return (
    <div className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="text-lg font-bold text-[#24322b]">Order summary</div>
      <div className="flex items-center justify-between text-sm">
        <span>Items</span>
        <span>{totalQty}</span>
      </div>
      <div className="flex items-center justify-between text-sm">
        <span>Subtotal</span>
        <span>{formatMoney(displayTotal)}</span>
      </div>
      <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-sm">
        <span className="font-semibold">Total</span>
        <span className="font-semibold">{formatMoney(displayTotal)}</span>
      </div>
    </div>
  );
}
