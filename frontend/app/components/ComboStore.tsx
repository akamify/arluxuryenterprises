"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { COMBO, clampQuantity, comboPrice, isComboProduct, type ComboProduct } from "../lib/combo";

type Store = {
  price: number | null;
  quantity: number;
  setQuantity: (quantity: number) => void;
  add: (quantity: number) => void;
  checkout: (quantity: number) => Promise<void>;
  busy: boolean;
  error: string;
  clearError: () => void;
};
const Context = createContext<Store | null>(null);

export function ComboStore({ children }: { children: React.ReactNode }) {
  const [price, setPrice] = useState<number | null>(null);
  const [quantity, setQuantityState] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const productRequest = useRef<Promise<ComboProduct> | null>(null);
  const checkoutInProgress = useRef(false);

  useEffect(() => {
    const read = () => {
      try { setQuantityState(clampQuantity(Number(localStorage.getItem(COMBO.cartKey)))); }
      catch { /* An in-memory cart still works when storage is restricted. */ }
    };
    read();
    window.addEventListener("storage", read);
    window.addEventListener("ar-clean:cart", read);
    return () => { window.removeEventListener("storage", read); window.removeEventListener("ar-clean:cart", read); };
  }, []);

  const setQuantity = useCallback((value: number) => {
    const next = clampQuantity(value);
    setQuantityState(next);
    setError("");
    try { localStorage.setItem(COMBO.cartKey, String(next)); }
    catch { setError("Your cart will be kept for this visit. Allow browser storage to continue to checkout."); }
  }, []);

  const add = (value: number) => setQuantity(quantity + value);

  // Share one catalog request for current storefront prices; checkout always revalidates.
  const getProduct = useCallback(() => {
    if (!productRequest.current) {
      productRequest.current = (async () => {
        const response = await fetch("/api/user/show-product?page=1&limit=20", { signal: AbortSignal.timeout(8000), cache: "no-store" });
        if (!response.ok) throw new Error("We couldn’t check availability. Please try again or contact support.");
        const payload = await response.json();
        const rows: Partial<ComboProduct>[] = payload?.products || (Array.isArray(payload?.data) ? payload.data : payload?.data?.products) || [];
        const product = rows.find(isComboProduct);
        if (!product) throw new Error("This combo is currently unavailable for online checkout. Please contact us for availability.");
        setPrice(comboPrice(product));
        return product;
      })().catch(error => { productRequest.current = null; throw error; });
    }
    return productRequest.current;
  }, []);

  useEffect(() => {
    void getProduct().catch(() => { /* Availability errors are shown when checkout is requested. */ });
  }, [getProduct]);

  const checkout = async (value: number) => {
    if (checkoutInProgress.current) return;
    const qty = clampQuantity(value);
    if (!qty) return;
    checkoutInProgress.current = true;
    setBusy(true);
    setError("");
    try {
      // A fresh stock check is made for each checkout attempt.
      productRequest.current = null;
      const product = await getProduct();
      if (Number(product.quantity || 0) < qty) throw new Error("The requested quantity is currently unavailable. Please choose fewer packs or contact support.");
      const currentPrice = comboPrice(product)!;
      localStorage.setItem("buy_now_item", JSON.stringify({ product_id: product.product_id, title: `${COMBO.brand} ${COMBO.name}`, qty, price: currentPrice, mrp: currentPrice, image: COMBO.thumbnail, color: "", size: "" }));
      window.location.assign("/checkout");
    } catch (error) {
      setError(error instanceof Error ? error.message : "Checkout is unavailable. Please try again.");
    } finally {
      checkoutInProgress.current = false;
      setBusy(false);
    }
  };

  return <Context.Provider value={{ price, quantity, setQuantity, add, checkout, busy, error, clearError: () => setError("") }}>{children}</Context.Provider>;
}

export function useComboStore() {
  const store = useContext(Context);
  if (!store) throw new Error("Combo controls must be inside the storefront.");
  return store;
}
