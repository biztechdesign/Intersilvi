import { horseProductDetails } from "@/lib/product/mock";
import type { Money } from "@/lib/commerce/types";
import type { StockProductDetail } from "@/lib/product/types";
import type { AppliedLogo } from "@/lib/cart/types";

/**
 * Quickorder lines. Each line is one product with its own colours, logo/motif, printed texts, extras and quantity, so a
 * club can build a whole order on one page and send it to the regular cart in one go.
 * PROTOTYPE: the catalogue is the horse rosette mock data; extras (tassel, ribbon cut) are the client's wireframe options
 * and do not change the price until the backend supplies option prices.
 */

/** Only products with a price can be ordered here. */
export const catalogue: StockProductDetail[] = horseProductDetails.filter((p) => p.price.unit && p.purchasable);

export const priceOf = (p: StockProductDetail): Money => p.price.unit!;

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
  /** True while the quantity follows the number of texts. Typing a quantity switches it to manual. */
  quantityFromTexts: boolean;
  quantity: number;
  tassel: TasselId;
  cut: CutId;
}

let seq = 0;
export const newLine = (productId: string): QuickLine => ({
  key: `q${++seq}`,
  productId,
  texts: [],
  quantityFromTexts: false,
  quantity: 1,
  tassel: "none",
  cut: "v-cut",
});

export const productOf = (line: QuickLine) => catalogue.find((p) => p.id === line.productId)!;

/** What is still missing before the line can go to the cart. Empty when complete. */
export function missingFor(line: QuickLine): string[] {
  const p = productOf(line);
  const out: string[] = [];
  if (!line.variantId) out.push("ribbon colours");
  if (p.rules.centreColourRequired && !line.centreId) out.push("centre disc colour");
  if (line.quantity < p.rules.quantity.min) out.push("quantity");
  return out;
}

export const extrasSummary = (line: QuickLine) => {
  const parts: string[] = [];
  if (line.tassel !== "none") parts.push(`Tassel: ${TASSELS.find((t) => t.id === line.tassel)!.name}`);
  if (line.cut !== "v-cut") parts.push(`Cut: ${CUTS.find((c) => c.id === line.cut)!.name}`);
  return parts.join(" · ");
};

/** Products whose name or article number contains the query. */
export function searchCatalogue(query: string, limit = 8): StockProductDetail[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  return catalogue.filter((p) => p.name.toLowerCase().includes(q) || p.articleNumber.toLowerCase().includes(q)).slice(0, limit);
}
