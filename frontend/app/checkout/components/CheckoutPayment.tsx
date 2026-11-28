"use client";

import { useRef, useState } from "react";
import OrderSummary from "./OrderSummary";
import { getUserEmail, getUserToken } from "../../utils/auth";
import { trackPurchase } from "../../utils/metaPixel";
import { COMBO } from "../../lib/combo";

const API_BASE = "/api/user";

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
  selectedAddress: string | number | null;
  onSuccess: (
    orderId: string | number,
    meta?: { paymentMethod?: "RAZORPAY" | "COD"; amount?: number; currency?: string },
  ) => void;
  onError: (message: string, meta?: { failedPage?: boolean; orderId?: string | number }) => void;
  mode?: "cart" | "buy_now";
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

type RazorpayResponse = {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
};

type RazorpayFailureResponse = {
  error?: {
    description?: string;
    reason?: string;
    metadata?: {
      order_id?: string;
      payment_id?: string;
    };
  };
};

type RazorpayInstance = {
  open: () => void;
  on?: (event: "payment.failed", handler: (response: RazorpayFailureResponse) => void) => void;
};

type RazorpayConstructor = new (options: Record<string, unknown>) => RazorpayInstance;

const getRazorpay = () => (window as Window & { Razorpay?: RazorpayConstructor }).Razorpay;

const loadRazorpay = () =>
  new Promise<boolean>((resolve) => {
    if (typeof window === "undefined") return resolve(false);
    if (getRazorpay()) return resolve(true);
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });

export default function CheckoutPayment({
  items,
  selectedAddress,
  onSuccess,
  onError,
  mode = "cart",
  promo,
  promoCode,
  promoMessage,
  promoLoading,
  onPromoCodeChange,
  onApplyPromo,
  onRemovePromo,
}: Props) {
  const [paying, setPaying] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<"RAZORPAY" | "COD">("RAZORPAY");
  const trackedOrders = useRef(new Set<string>());
  const checkoutKey = useRef("");
  const checkoutFingerprint = useRef("");

  const recordPurchase = (orderId: string | number | undefined, amount: number, currency: string) => {
    if (!orderId || trackedOrders.current.has(String(orderId))) return;
    try {
      trackPurchase({
        orderId: String(orderId),
        value: amount,
        currency,
        paymentMethod,
        items: items.map((item) => ({
          productId: item.product_id,
          quantity: Number(item.qty || item.quantity || 1),
          price: Number(item.price || 0),
        })),
      });
      trackedOrders.current.add(String(orderId));
    } catch {
      console.warn("Meta Purchase tracking failed for the confirmed order.");
    }
  };

  const failToPage = (message: string, orderId?: string | number) => {
    onError(message, { failedPage: true, orderId });
    setPaying(false);
  };

  const clearCheckoutState = async () => {
    if (mode === "cart") {
      const cartId = localStorage.getItem("cart_id") || "";
      if (cartId) {
        await fetch(`${API_BASE}/clear-cart`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ cart_id: cartId }),
        }).catch(() => undefined);
      }
    } else {
      localStorage.removeItem("buy_now_item");
    }
    localStorage.removeItem("checkout_selected_address_id");
    localStorage.removeItem("purefire_checkout_promo");
    localStorage.removeItem(COMBO.cartKey);
    window.dispatchEvent(new Event("ar-clean:cart"));
  };

  const handlePay = async () => {
    if (!selectedAddress) {
      onError("Please select an address.");
      return;
    }
    if (!items.length) {
      onError("Your cart is empty.");
      return;
    }
    const fingerprint = JSON.stringify({ items, selectedAddress, paymentMethod, promo: promo?.code });
    if (!checkoutKey.current || checkoutFingerprint.current !== fingerprint) {
      checkoutKey.current = crypto.randomUUID();
      checkoutFingerprint.current = fingerprint;
    }
    setPaying(true);
    onError("");
    try {
      const itemsPayload = items.map((i) => ({
        product_id: i.product_id,
        quantity: i.qty || i.quantity || 1,
        color: i.color || "",
        size: i.size || "",
      }));
      const orderRes = await fetch(`${API_BASE}/create-order`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-user-token": getUserToken(),
        },
        body: JSON.stringify({
          items: itemsPayload,
          idempotency_key: checkoutKey.current,
          address_id: selectedAddress,
          email: getUserEmail(),
          promo_code: promo?.code || "",
          payment_method: paymentMethod,
        }),
      });
      const orderJson = await orderRes.json();
      if (!orderRes.ok || !orderJson.status) {
        failToPage(orderJson.message || "Failed to create order", orderJson.local_order_id);
        return;
      }

      if (paymentMethod === "COD") {
        recordPurchase(
          orderJson.order_id || orderJson.local_order_id,
          Number(orderJson.amount || 0) / 100,
          orderJson.currency || "INR",
        );
        await clearCheckoutState();
        onSuccess(orderJson.order_id || orderJson.local_order_id, {
          paymentMethod: "COD",
          amount: Number(orderJson.amount || 0) / 100,
          currency: orderJson.currency || "INR",
        });
        return;
      }

      const ready = await loadRazorpay();
      if (!ready) {
        failToPage("Razorpay SDK failed to load", orderJson.local_order_id);
        return;
      }

      const options = {
        key: orderJson.key,
        amount: orderJson.amount,
        currency: orderJson.currency,
        name: "AR CLEAN",
        description: "Order payment",
        order_id: orderJson.order?.id,
        prefill: { email: getUserEmail() },
        handler: async (response: RazorpayResponse) => {
          try {
          const verifyRes = await fetch(`${API_BASE}/payment-success`, {
            method: "POST",
            headers: { "Content-Type": "application/json", "x-user-token": getUserToken() },
            body: JSON.stringify({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            }),
          });
          const verifyJson = await verifyRes.json();
          if (verifyRes.ok && verifyJson?.status) {
            recordPurchase(
              verifyJson.order_id || orderJson.local_order_id,
              Number(orderJson.amount || 0) / 100,
              orderJson.currency || "INR",
            );
            await clearCheckoutState();
            onSuccess(verifyJson.order_id || orderJson.local_order_id, {
              paymentMethod: "RAZORPAY",
              amount: Number(orderJson.amount || 0) / 100,
              currency: orderJson.currency || "INR",
            });
          } else {
            failToPage(
              verifyJson?.message || "Payment confirmation is pending. Check My Orders or contact support before paying again.",
              verifyJson?.order_id || orderJson.local_order_id,
            );
          }
          } catch {
            failToPage("Payment confirmation is pending. Check My Orders or contact support with your payment ID before paying again.", response.razorpay_order_id);
          }
        },
        modal: {
          ondismiss: () => setPaying(false),
        },
        theme: { color: "#0B234B" },
      };

      const Razorpay = getRazorpay();
      if (!Razorpay) {
        failToPage("Razorpay checkout unavailable", orderJson.local_order_id);
        return;
      }
      const rzp = new Razorpay(options);
      rzp.on?.("payment.failed", (response) => {
        failToPage(
          response.error?.description || response.error?.reason || "Payment failed. Please try again.",
          orderJson.local_order_id || response.error?.metadata?.order_id,
        );
      });
      rzp.open();
    } catch (err: unknown) {
      failToPage(err instanceof Error ? err.message : "Payment failed");
    }
  };

  return (
    <OrderSummary
      items={items}
      onPay={handlePay}
      paying={paying}
      disabled={!selectedAddress}
      paymentMethod={paymentMethod}
      onPaymentMethodChange={setPaymentMethod}
      promo={promo}
      promoCode={promoCode}
      promoMessage={promoMessage}
      promoLoading={promoLoading}
      onPromoCodeChange={onPromoCodeChange}
      onApplyPromo={onApplyPromo}
      onRemovePromo={onRemovePromo}
    />
  );
}
