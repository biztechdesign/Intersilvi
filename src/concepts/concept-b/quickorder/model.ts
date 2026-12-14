import { horseProductDetails } from "@/lib/product/mock";
import { ribbonColours, ribbonName } from "@/lib/commerce/mock/ribbons";
import type { Money, RibbonColourId, RibbonPatternId, RosetteArtSpec } from "@/lib/commerce/types";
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

/* ---------- Colour & pattern per part ---------- */

/**
 * The four parts of a rosette that each take their own colour and pattern, in the order the customer sees them.
 * `text`: the part can carry a printed text, so the popup shows a text step while it is selected.
 */
export const PARTS = [
  { id: "rosette", name: "Rosette", hint: "Outer pleated ring", text: false },
  { id: "middle", name: "Middle layer", hint: "Inner pleated ring", text: false },
  { id: "centre", name: "Centre button", hint: "Disc in the middle", text: false },
  { id: "ribbon", name: "Ribbon", hint: "Hanging tails", text: true },
] as const;
export type PartId = (typeof PARTS)[number]["id"];

export const PATTERNS: { id: RibbonPatternId; name: string }[] = [
  { id: "stripes", name: "Stripes" },
  { id: "lines", name: "Fine lines" },
  { id: "dots", name: "Dots" },
  { id: "stars", name: "Stars" },
  { id: "hearts", name: "Hearts" },
  { id: "paws", name: "Paws" },
  { id: "checks", name: "Checks" },
];

export const COLOURS = ribbonColours;

export interface PartStyle {
  colour?: RibbonColourId;
  pattern?: RibbonPatternId;
  /** Print colour of the pattern. Missing means a legible ink chosen from the part colour. */
  patternInk?: RibbonColourId;
  /** Printed text, only on parts that take text (see PARTS). */
  text?: string;
  /** Print colour of the text. Missing means a legible ink chosen from the part colour. */
  textInk?: RibbonColourId;
}
export type Parts = Record<PartId, PartStyle>;

export const emptyParts = (): Parts => ({
  rosette: {},
  middle: {},
  centre: {},
  ribbon: {},
});

export const patternName = (id: RibbonPatternId) => PATTERNS.find((p) => p.id === id)!.name;

/** "Purple · Stars in White · “Winner” in Gold", or "Not chosen". */
export const partLabel = (s: PartStyle) =>
  s.colour
    ? [
        ribbonName(s.colour),
        s.pattern ? `${patternName(s.pattern)}${s.patternInk ? ` in ${ribbonName(s.patternInk)}` : ""}` : null,
        s.text?.trim() ? `“${s.text.trim()}”${s.textInk ? ` in ${ribbonName(s.textInk)}` : ""}` : null,
      ]
        .filter(Boolean)
        .join(" · ")
    : "Not chosen";

export const partsDone = (parts: Parts) => PARTS.every((p) => !!parts[p.id].colour);
export const partsStarted = (parts: Parts) => PARTS.some((p) => !!parts[p.id].colour);

/** The patterned and printed parts as one short line, e.g. "Rosette: Stars · Ribbon: Stripes, “Winner”". */
export const patternSummary = (parts: Parts) =>
  PARTS.filter((p) => parts[p.id].pattern || parts[p.id].text?.trim())
    .map((p) => {
      const s = parts[p.id];
      return `${p.name}: ${[s.pattern ? patternName(s.pattern) : null, s.text?.trim() ? `“${s.text.trim()}”` : null].filter(Boolean).join(", ")}`;
    })
    .join(" · ");

/** Picture of the configured rosette. Unchosen parts are white, so the customer sees what is still blank. */
export function partsArt(p: StockProductDetail, parts: Parts): RosetteArtSpec {
  const c = (id: PartId): RibbonColourId => parts[id].colour ?? "white";
  const rings = p.art?.shape === "luxury" ? [c("rosette"), c("middle"), c("middle")] : [c("rosette"), c("middle")];
  return {
    shape: p.art?.shape ?? "classic",
    rings,
    tails: [c("ribbon"), c("ribbon"), c("ribbon")],
    centre: c("centre"),
    centreLabel: p.art?.centreLabel,
    patterns: {
      rings: p.art?.shape === "luxury" ? [parts.rosette.pattern, parts.middle.pattern, parts.middle.pattern] : [parts.rosette.pattern, parts.middle.pattern],
      centre: parts.centre.pattern,
      tails: parts.ribbon.pattern,
    },
    patternInks: {
      rings: p.art?.shape === "luxury" ? [parts.rosette.patternInk, parts.middle.patternInk, parts.middle.patternInk] : [parts.rosette.patternInk, parts.middle.patternInk],
      centre: parts.centre.patternInk,
      tails: parts.ribbon.patternInk,
    },
    tailText: parts.ribbon.text?.trim() || undefined,
    tailInk: parts.ribbon.textInk,
  };
}

/* ---------- Extras ---------- */

export const TASSELS = [
  { id: "none", name: "None" },
  { id: "gold", name: "Gold" },
  { id: "silver", name: "Silver" },
  { id: "white", name: "White" },
  { id: "black", name: "Black" },
  { id: "red", name: "Red" },
  { id: "blue", name: "Blue" },
  { id: "matching", name: "Matching (chosen by us)" },
] as const;

export const CLASPS = [
  { id: "none", name: "None" },
  { id: "standard", name: "Standard" },
  { id: "safety-pin", name: "Safety pin" },
  { id: "clip", name: "Clip" },
  { id: "magnet", name: "Magnet" },
] as const;

export const CUTS = [
  { id: "standard", name: "None / standard" },
  { id: "v-cut", name: "V-cut" },
  { id: "wavy", name: "Wavy cut" },
  { id: "round", name: "Round cut" },
  { id: "pointed", name: "Pointed" },
] as const;

export type TasselId = (typeof TASSELS)[number]["id"];
export type ClaspId = (typeof CLASPS)[number]["id"];
export type CutId = (typeof CUTS)[number]["id"];

/* ---------- Texts ---------- */

/** One printed text and how many rosettes get it. */
export interface TextVariant {
  text: string;
  quantity: number;
}

export interface QuickLine {
  /** Local key for this page only; the cart line id is built from the configuration when it is added. */
  key: string;
  productId: string;
  /** Colour and optional pattern for each part. */
  parts: Parts;
  logo?: AppliedLogo;
  /** Printed texts, each with its own quantity (e.g. "Class 1" × 25). */
  texts: TextVariant[];
  /** True while the quantity is the sum of the text quantities. The customer can switch back to a manual quantity. */
  quantityFromTexts: boolean;
  quantity: number;
  tassel: TasselId;
  clasp: ClaspId;
  cut: CutId;
}

const key = () => `q${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

export const newLine = (productId: string): QuickLine => ({
  key: key(),
  productId,
  parts: emptyParts(),
  texts: [],
  quantityFromTexts: false,
  quantity: 1,
  tassel: "none",
  clasp: "none",
  cut: "standard",
});

export const textsTotal = (texts: TextVariant[]) => texts.reduce((n, t) => n + t.quantity, 0);

/** An independent copy: new key, own arrays, so editing the copy never changes the original. */
export const duplicateLine = (line: QuickLine): QuickLine => ({
  ...structuredClone(line),
  key: key(),
});

export const productOf = (line: QuickLine) => catalogue.find((p) => p.id === line.productId)!;

export type Problem = "unavailable" | "colours" | "quantity";

/** What stops the item from going to the cart, in the order the customer meets it in the row. Empty when complete. */
export function problemsOf(line: QuickLine): Problem[] {
  const p = productOf(line);
  const out: Problem[] = [];
  if (!isOrderable(p)) out.push("unavailable");
  if (!partsDone(line.parts)) out.push("colours");
  const { min, max } = p.rules.quantity;
  if (line.quantity < min || line.quantity > max) out.push("quantity");
  return out;
}

export const tasselName = (id: TasselId) => TASSELS.find((t) => t.id === id)!.name;
export const claspName = (id: ClaspId) => CLASPS.find((c) => c.id === id)!.name;
export const cutName = (id: CutId) => CUTS.find((c) => c.id === id)!.name;

/** The chosen extras as "Tassel: Gold" labels; "None" / standard choices are left out. */
export function extrasOf(line: QuickLine): string[] {
  const out: string[] = [];
  if (line.tassel !== "none") out.push(`Tassel: ${tasselName(line.tassel)}`);
  if (line.clasp !== "none") out.push(`Clasp: ${claspName(line.clasp)}`);
  if (line.cut !== "standard") out.push(`Cut: ${cutName(line.cut)}`);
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
  /* An empty query lists the whole catalogue, so the dropdown can open as soon as the field is focused. */
  if (!q) return catalogue.slice();
  return catalogue.filter((p) => p.name.toLowerCase().includes(q) || p.articleNumber.toLowerCase().includes(q)).slice(0, limit);
}

/* ---------- Persistence ---------- */

/**
 * The unfinished order is kept in this browser tab (sessionStorage, the same mechanism as the prototype cart and
 * account), so a refresh, a product page visit or a trip to the cart does not lose it. Nothing is sent anywhere.
 * Uploaded logo previews are object URLs and do not survive a reload; the row then shows a neutral logo mark.
 */
const STORE_KEY = "intersilvi:quickorder:v2";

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
