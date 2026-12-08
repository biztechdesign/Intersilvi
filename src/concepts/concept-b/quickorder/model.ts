import { horseProductDetails } from "@/lib/product/mock";
import type { Money } from "@/lib/commerce/types";
import type { StockProductDetail } from "@/lib/product/types";
import type { AppliedLogo } from "@/lib/cart/types";

/**
 * Quick order items. Each item is one product with its own colours, logo/motif, printed texts, extras and quantity, so a
 * club can build a whole order on one page and send it to the regular cart in one go.
 * PROTOTYPE: the catalogue is the horse rosette mock data; extras (tassel, ribbon cut) are the client's wireframe options
 * and carry no price until the backend supplies option prices, so they never change the subtotal here.
 */

/** Every horse rosette, orderable or not: unavailable products are shown in search but cannot be added. */
export const catalogue: StockProductDetail[] = horseProductDetails;

export const isOrderable = (p: StockProductDetail) => p.purchasable && !!p.price.unit;

export const priceOf = (p: StockProductDetail): Money => p.price.unit ?? { amount: 0, currency: "SEK" };

export const TASSELS = [
  { id: "none", name: "No tassel" },
  { id: "gold", name: "Gold" },
  { id: "silver", name: "Silver" },
  { id: "matching", name: "Matching ribbon colour" },
] as const;

export const CUTS = [
  { id: "v-cut", name: "V-cut" },
  { id: "straight", name: "Straight" },
  { id: "fishtail", name: "Fishtail" },
] as const;

export type TasselId = (typeof TASSELS)[number]["id"];
export type CutId = (typeof CUTS)[number]["id"];

export interface QuickLine {
  /** Local key for this page only; the cart line id is built from the configuration when it is added. */
  key: string;
  productId: string;
  variantId?: string;
  centreId?: string;
  logo?: AppliedLogo;
  /** Printed texts, one per rosette (e.g. class names or placings). */
  texts: string[];
  /** True while the quantity follows the number of texts. The customer can switch back to a manual quantity. */
  quantityFromTexts: boolean;
  quantity: number;
  tassel: TasselId;
  cut: CutId;
}

const key = () => `q${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

export const newLine = (productId: string): QuickLine => ({
  key: key(),
  productId,
  texts: [],
  quantityFromTexts: false,
  quantity: 1,
  tassel: "none",
  cut: "v-cut",
});

/** An independent copy: new key, own arrays, so editing the copy never changes the original. */
export const duplicateLine = (line: QuickLine): QuickLine => ({ ...structuredClone(line), key: key() });

export const productOf = (line: QuickLine) => catalogue.find((p) => p.id === line.productId)!;

export type Problem = "unavailable" | "colours" | "centre" | "quantity";

/** What stops the item from going to the cart, in the order the customer meets it in the row. Empty when complete. */
export function problemsOf(line: QuickLine): Problem[] {
  const p = productOf(line);
  const out: Problem[] = [];
  if (!isOrderable(p)) out.push("unavailable");
  const v = p.variants.find((x) => x.id === line.variantId);
  if (!v || !v.available) out.push("colours");
  if (p.rules.centreColourRequired && !p.centreColours.some((c) => c.id === line.centreId && c.available)) out.push("centre");
  const { min, max } = p.rules.quantity;
  if (line.quantity < min || line.quantity > max) out.push("quantity");
  return out;
}

const tasselName = (id: TasselId) => TASSELS.find((t) => t.id === id)!.name;
const cutName = (id: CutId) => CUTS.find((c) => c.id === id)!.name;

/** The extras that differ from the standard rosette, as short labels. The V-cut is standard, so it is not an extra. */
export function extrasOf(line: QuickLine): string[] {
  const out: string[] = [];
  if (line.tassel === "matching") out.push("Tassel in ribbon colour");
  else if (line.tassel !== "none") out.push(`${tasselName(line.tassel)} tassel`);
  if (line.cut !== "v-cut") out.push(`${cutName(line.cut)} cut`);
  return out;
}

export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/* ---------- Search ---------- */

/**
 * Product search for the Quick order. PROTOTYPE: filters the mock catalogue after a short delay, like the other
 * repositories, so the loading state is real when a catalogue API replaces it.
 */
export async function searchProducts(query: string, limit = 8): Promise<StockProductDetail[]> {
  await new Promise((r) => setTimeout(r, 180));
  const q = query.trim().toLowerCase();
  if (!q) return [];
  return catalogue.filter((p) => p.name.toLowerCase().includes(q) || p.articleNumber.toLowerCase().includes(q)).slice(0, limit);
}

/* ---------- Persistence ---------- */

/**
 * The unfinished order is kept in this browser tab (sessionStorage, the same mechanism as the prototype cart and
 * account), so a refresh, a product page visit or a trip to the cart does not lose it. Nothing is sent anywhere.
 * Uploaded logo previews are object URLs and do not survive a reload; the row then shows a neutral logo mark.
 */
const STORE_KEY = "intersilvi:quickorder:v1";

export function readOrder(): QuickLine[] | null {
  try {
    const raw = window.sessionStorage.getItem(STORE_KEY);
    if (!raw) return null;
    const lines = JSON.parse(raw) as QuickLine[];
    /* Drop items whose product no longer exists. */
    return Array.isArray(lines) ? lines.filter((l) => catalogue.some((p) => p.id === l.productId)) : null;
  } catch {
    return null;
  }
}

export function writeOrder(lines: QuickLine[]) {
  try {
    window.sessionStorage.setItem(STORE_KEY, JSON.stringify(lines));
  } catch {
    /* Storage full or blocked: the order still works for this visit. */
  }
}
