"use client";

import { formatComboPrice } from "../lib/combo";
import { useComboStore } from "./ComboStore";

export default function ComboPrice({ quantity = 1 }: { quantity?: number }) {
  const { price } = useComboStore();
  return <span aria-label={price === null ? "Checking current price" : undefined}>{formatComboPrice(price, quantity)}</span>;
}
