export const COMBO = {
  name: "Home Cleaning Combo Pack",
  brand: "AR CLEAN",
  image: "/images/ar-clean-pack-800.webp",
  thumbnail: "/images/ar-clean-pack-480.webp",
  href: "/product",
  cartKey: "ar_clean_combo_qty",
  maxQuantity: 20,
  description: "Four everyday cleaning essentials for your kitchen, glass, bathroom and home, together in one convenient combo pack.",
} as const;

export const comboContents = [
  { name: "Floor Cleaner Concentrate", size: "100 ml", use: "For general home cleaning", detail: "A concentrated cleaning essential. Follow the dilution instructions on the bottle before use.", crop: "125 540 220 510" },
  { name: "Glass Cleaner", size: "250 ml", use: "For glass and mirrors", detail: "A dedicated spray for your glass-cleaning routine. Follow the label directions and check surface compatibility.", crop: "350 410 270 640" },
  { name: "Dish Wash Liquid", size: "250 ml", use: "For everyday dishwashing", detail: "A kitchen essential for washing utensils. Use as directed and rinse utensils thoroughly.", crop: "590 480 285 570" },
  { name: "Toilet Cleaner", size: "250 ml", use: "For your bathroom routine", detail: "An angled-neck bottle for toilet cleaning. Read the precautions on the label and never mix cleaning products.", crop: "875 435 260 615" },
] as const;

export const comboFAQs = [
  { q: "What is included in the combo?", a: "One Floor Cleaner Concentrate (100 ml), one Glass Cleaner (250 ml), one Dish Wash Liquid (250 ml) and one Toilet Cleaner (250 ml). The four products are sold together as one combo pack." },
  { q: "Can I buy the products separately?", a: "This website currently offers one complete combo pack. The four bottles are included together, and the quantity selector changes the number of complete packs." },
  { q: "How should I use the products?", a: "Read the instructions and precautions on each bottle. Follow the recommended dilution where applicable, test surface compatibility, keep away from children, and never mix cleaning products." },
  { q: "Where can I find ingredient information?", a: "Ingredient and usage information is printed on the individual bottles. Contact us if you need clarification before placing an order." },
  { q: "What are the delivery charges and timings?", a: "Delivery availability, charges and timing depend on your address. Check Shipping Information or contact support for details before ordering." },
  { q: "How do I track an order or report a problem?", a: "Sign in to your account and open My Orders for available order updates. For a damaged, missing or incorrect item, contact support with your order ID and refer to the published return and refund policies." },
] as const;

export type ComboProduct = {
  product_id: number | string;
  sku?: string;
  name?: string;
  title?: string;
  price?: number;
  selling_price?: number;
  quantity?: number;
};

export function comboPrice(product: Partial<ComboProduct>): number | null {
  const price = Number(product.selling_price ?? product.price);
  return Number.isFinite(price) && price > 0 ? price : null;
}

export function formatComboPrice(price: number | null, quantity = 1) {
  return price === null ? "—" : `₹${(price * quantity).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
}

export function isComboProduct(product: Partial<ComboProduct>): product is ComboProduct {
  if (!product || typeof product !== "object") return false;
  const name = product.name || product.title || "";
  return Boolean(product.product_id) && (product.sku === "AR-CLEAN-COMBO" || (/(?:ar\s*clean|home\s*cleaning|cleaning)/i.test(name)
    && /combo|pack/i.test(name))) && comboPrice(product) !== null;
}

export function clampQuantity(value: number) {
  return Number.isFinite(value) ? Math.min(COMBO.maxQuantity, Math.max(0, Math.floor(value))) : 0;
}
