"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { FiDownload } from "react-icons/fi";
import DeliveryAddressBox from "./components/DeliveryAddressBox";
import DeliveryProgress from "./components/DeliveryProgress";
import ItemsGrid from "./components/ItemsGrid";
import OrderHeader from "./components/OrderHeader";
import OrderSummaryBox from "./components/OrderSummaryBox";
import PaymentMeta from "./components/PaymentMeta";
import SimilarProductsRail from "./components/SimilarProductsRail";
import UpdatesDrawer from "./components/UpdatesDrawer";
import CancelOrderPanel from "./components/CancelOrderPanel";
import useOrderDetail from "./components/useOrderDetail";
import { formatMoney, formatOrderId, formatStatus } from "./components/orderUtils";
import { getUserToken } from "../../utils/auth";

export default function OrderDetailPage() {
  const params = useParams();
  const orderId = (params?.orderId as string) || "";
  const [copiedKey, setCopiedKey] = useState<"order" | "txn" | null>(null);
  const [updatesOpen, setUpdatesOpen] = useState(false);
  const [updatesVisible, setUpdatesVisible] = useState(false);
  const [invoiceMessage, setInvoiceMessage] = useState("");
  const { authReady, order, setOrder, loading, error } = useOrderDetail(orderId);

  useEffect(() => {
    if (!copiedKey) return;
    const timer = window.setTimeout(() => setCopiedKey(null), 1400);
    return () => window.clearTimeout(timer);
  }, [copiedKey]);

  useEffect(() => {
    if (!updatesVisible) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [updatesVisible]);

  const openUpdates = () => {
    setUpdatesVisible(true);
    window.requestAnimationFrame(() => setUpdatesOpen(true));
  };

  const closeUpdates = () => {
    setUpdatesOpen(false);
    window.setTimeout(() => setUpdatesVisible(false), 220);
  };

  if (!authReady) {
    return (
      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      </main>
    );
  }

  if (loading) {
    return (
      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm animate-pulse">
          <div className="h-4 w-40 bg-black/10 rounded" />
          <div className="h-3 w-60 bg-black/10 rounded" />
          <div className="h-24 bg-black/10 rounded" />
          <div className="h-24 bg-black/10 rounded" />
        </div>
      </main>
    );
  }

  if (error) {
    return (
      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-700 shadow-sm">
          {error}
        </div>
      </main>
    );
  }

  if (!order) {
    return (
      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid gap-4 rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <div className="text-lg font-semibold">Order not found</div>
          <div className="text-sm text-[var(--muted)]">
            We could not locate this order. Please check the order id.
          </div>
          <div>
            <Link href="/orders" className="btn btn-ghost px-4 py-2">
              Back to orders
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const orderKey = order.order_id ?? order._id ?? "";
  const orderDisplayId = formatOrderId(order.order_id ?? order._id);
  const txnId = order.razorpay_payment_id || order.razorpay_order_id || "";
  const items = order.items || [];
  const totalQty = items.reduce((sum, it) => sum + (Number(it.quantity) || 0), 0) || 0;
  const totalPrice = items.reduce(
    (sum, it) => sum + (Number(it.price) || 0) * (Number(it.quantity) || 0),
    0,
  );
  const created = order.createdAt ? new Date(order.createdAt).toLocaleDateString() : "";
  const createdDate = order.createdAt ? new Date(order.createdAt) : new Date();
  const etaDays = Number(order.courier_etd || 0);
  const etaDate = etaDays
    ? new Date(createdDate.getTime() + etaDays * 24 * 60 * 60 * 1000)
    : null;
  const etaLabel = etaDate
    ? `${etaDate.getDate()}-${etaDate.getMonth() + 1}-${etaDate.getFullYear()}`
    : "";
  const statusKey = String(order.status || "PENDING").trim().toUpperCase();
  const cancelled = statusKey === "CANCELLED";
  const returnedRejected = statusKey === "RETURN_REJECTED";
  const returnRequested = statusKey === "RETURN_REQUESTED";
  const returnAccepted = statusKey === "RETURN_ACCEPTED" || statusKey === "RETURN_APPROVED";
  const outForPickup = statusKey === "OUT_FOR_PICKUP";
  const pickedUp = statusKey === "PICKED_UP";
  const refunded = statusKey === "REFUNDED";
  const delivered = statusKey === "DELIVERED";
  const shipped = statusKey === "SHIPPED";
  const outForDelivery = statusKey === "OUT_FOR_DELIVERY";
  const confirmed = statusKey === "CONFIRMED";
  const returnFlowActive = returnRequested || returnAccepted || outForPickup || pickedUp || refunded || returnedRejected;
  const baseSteps = ["Placed", "Confirmed", "Shipped", "Out for delivery", "Delivered"];
  const returnSteps = ["Return requested"];
  if (returnAccepted || returnedRejected || outForPickup || pickedUp || refunded) {
    returnSteps.push(returnedRejected ? "Request declined" : "Request accepted");
  }
  if (outForPickup || pickedUp || refunded) returnSteps.push("Out for pickup");
  if (pickedUp || refunded) returnSteps.push("Picked up");
  if (refunded) returnSteps.push("Refunded");
  if (returnRequested) returnSteps.push("Request accepted");
  else if (returnAccepted) returnSteps.push("Out for pickup");
  else if (outForPickup) returnSteps.push("Picked up");
  else if (pickedUp) returnSteps.push("Refunded");
  const steps = cancelled ? ["Placed", "Confirmed", "Cancelled"] : returnFlowActive ? [...baseSteps, ...returnSteps] : baseSteps;
  let currentStep = 0;
  if (cancelled) currentStep = steps.length - 1;
  else if (returnFlowActive) currentStep = refunded || returnedRejected ? steps.length - 1 : steps.length - 2;
  else if (delivered) currentStep = 4;
  else if (outForDelivery) currentStep = 3;
  else if (shipped) currentStep = 2;
  else if (confirmed) currentStep = 1;
  const currentStatusLabel = steps[Math.min(currentStep, steps.length - 1)] || "";
  const progressPct =
    steps.length > 1 ? Math.round((currentStep / (steps.length - 1)) * 100) : 0;
  const stepGap = 72;
  const lineHeight = Math.max(0, (steps.length - 1) * stepGap);
  const progressHeight =
    steps.length > 1 ? Math.round((currentStep / (steps.length - 1)) * lineHeight) : 0;
  const seedProductId = items[0]?.product_id;
  const canCancel =
    !cancelled &&
    !returnFlowActive &&
    !shipped &&
    !outForDelivery &&
    !delivered &&
    !refunded;
  const copyText = async (value: string, key: "order" | "txn") => {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
    } catch {
      // ignore copy errors
    }
  };

  const downloadInvoice = async () => {
    setInvoiceMessage("");
    try {
      const response = await fetch(`/api/user/orders/${orderKey}/invoice/download`, {
        headers: { "x-user-token": getUserToken() },
      });
      if (!response.ok) {
        const payload = await response.json().catch(() => null);
        throw new Error(payload?.message || "Invoice is not available yet. Please contact support.");
      }
      const blob = await response.blob();
      const href = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = href;
      anchor.download = `invoice-${orderDisplayId}.pdf`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(href);
    } catch (downloadError) {
      setInvoiceMessage(downloadError instanceof Error ? downloadError.message : "Invoice is not available yet. Please contact support.");
    }
  };

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 md:py-10 lg:px-8">
      <div className="grid gap-5">
        <OrderHeader
          orderId={orderDisplayId}
          created={created}
          copiedKey={copiedKey}
          onCopy={copyText}
        />
        {delivered && (
          <div className="flex flex-col gap-3 rounded-2xl border border-[#dce6dc] bg-[#f7f4e9] p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="text-sm font-semibold">Invoice</div>
              {invoiceMessage && <div className="mt-1 text-xs text-[var(--muted)]">{invoiceMessage}</div>}
            </div>
            <button className="btn btn-ghost inline-flex items-center gap-2 px-4 py-2" onClick={downloadInvoice}>
              <FiDownload />
              Download Invoice
            </button>
          </div>
        )}

        <DeliveryProgress
          steps={steps}
          currentStep={currentStep}
          progressPct={progressPct}
          cancelled={cancelled}
          courierName={order.courier_name || ""}
          etaDays={etaDays || undefined}
          etaDate={etaLabel || undefined}
          statusNote={returnFlowActive ? currentStatusLabel : ""}
          onOpenUpdates={openUpdates}
        />

        <UpdatesDrawer
          open={updatesOpen}
          visible={updatesVisible}
          steps={steps}
          currentStep={currentStep}
          lineHeight={lineHeight}
          progressHeight={progressHeight}
          cancelled={cancelled}
          onClose={closeUpdates}
        />

        <div className="grid gap-5 md:grid-cols-[1.2fr_0.8fr] items-start">
          <div className="grid gap-4">
            <ItemsGrid items={items} formatMoney={formatMoney} />
            <SimilarProductsRail seedId={seedProductId} className="sm:hidden" />
            <PaymentMeta
              txnId={txnId}
              paymentStatus={formatStatus(order.payment_status)}
              paymentMethod={order.payment_method || "Razorpay"}
              copiedKey={copiedKey}
              onCopy={copyText}
            />
            <CancelOrderPanel
              orderId={String(orderKey)}
              disabled={!canCancel}
              onCancelled={(nextOrder) =>
                setOrder((prev) =>
                  prev
                    ? {
                      ...prev,
                      ...nextOrder,
                      status: nextOrder?.status || "cancelled",
                      payment_status:
                        nextOrder?.payment_status || prev.payment_status || "cancelled",
                    }
                    : prev,
                )
              }
            />
          </div>

          <div className="grid gap-4">
            <OrderSummaryBox
              totalQty={totalQty}
              totalPrice={totalPrice}
              orderAmount={Number(order.amount || 0)}
              formatMoney={formatMoney}
            />
            <DeliveryAddressBox
              name={order.FullName}
              phone1={order.phone1}
              phone2={order.phone2}
              addressLine1={order.address_line1}
              city={order.city}
              state={order.state}
              country={order.country}
              pinCode={order.pinCode}
              addressType={order.addressType}
            />
          </div>
        </div>

        <SimilarProductsRail seedId={seedProductId} className="hidden sm:block" />
      </div>
    </main>
  );
}
