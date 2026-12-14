import type { RibbonColourId, RosetteArtSpec, RosetteShape } from "@/lib/commerce/types";
import { horseProductDetails } from "@/lib/product/mock";

/**
 * PROTOTYPE sample records for My account, modelled on the client's current site so every tab can be reviewed with
 * realistic content. Generated from a fixed seed, so the same records appear on every visit; dates are counted back from
 * today so the period filters (last 7 days, last month …) always have something to show. Replace with the customer API.
 */

/* Small seeded generator (mulberry32): the same sequence every time. */
function seeded(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const pick = <T,>(r: () => number, xs: readonly T[]) => xs[Math.floor(r() * xs.length)]!;

export type OrderStatus = "pending" | "processing" | "shipped" | "cancelled";
export type OrderChannel = "web" | "phone";

export interface SampleOrderLine {
  productId: string;
  variantId: string;
  quantity: number;
}

export interface SampleOrder {
  id: string;
  number: string;
  /** ISO date (YYYY-MM-DD). */
  date: string;
  shipTo: string;
  status: OrderStatus;
  channel: OrderChannel;
  lines: SampleOrderLine[];
  /** Order total incl. VAT and delivery, as the order confirmation states it. */
  total: number;
}

const isoDaysAgo = (days: number) => {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() - days);
  return d.toISOString().slice(0, 10);
};

const products = horseProductDetails.filter((p) => p.purchasable && p.price.unit);

/**
 * Orders on the customer account. Web shop orders can be reordered; orders taken by phone or email (channel "phone") only
 * appear in Order history. Newest first, a few days apart.
 */
function buildOrders(): SampleOrder[] {
  const r = seeded(20260917);
  const out: SampleOrder[] = [];
  let day = 2;
  let web = 218;
  let phone = 10688;
  for (let i = 0; i < 238; i++) {
    const channel: OrderChannel = i % 9 === 2 || r() < 0.5 ? "phone" : "web";
    const lines: SampleOrderLine[] = Array.from({ length: 1 + Math.floor(r() * 3) }, () => {
      const p = pick(r, products);
      return { productId: p.id, variantId: pick(r, p.variants).id, quantity: pick(r, [5, 10, 10, 15, 20, 25, 30, 50]) };
    });
    const goods = lines.reduce((n, l) => n + (products.find((p) => p.id === l.productId)!.price.unit!.amount * l.quantity), 0);
    const total = Math.round(goods * 1.25 + 49);
    const status: OrderStatus = i < 3 ? (i === 1 ? "processing" : "pending") : r() < 0.62 ? "shipped" : r() < 0.7 ? "cancelled" : "shipped";
    out.push({
      id: `ord-${i}`,
      number: channel === "web" ? `2000000${String(web--).padStart(3, "0")}` : `0000${String(phone--).padStart(5, "0")}`,
      date: isoDaysAgo(day),
      shipTo: r() < 0.9 ? "SE" : pick(r, ["NO", "FI", "DK"]),
      status,
      channel,
      lines,
      total,
    });
    day += 1 + Math.floor(r() * 5);
  }
  return out;
}

let orderCache: SampleOrder[] | null = null;
export const sampleOrders = () => (orderCache ??= buildOrders());

/* ---------- Designs ---------- */

export interface SampleDesign {
  id: string;
  name: string;
  product: string;
  /** ISO date of the last change. */
  updated: string;
  art: RosetteArtSpec;
}

const PALETTES: [RibbonColourId, RibbonColourId, RibbonColourId][] = [
  ["royal-blue", "yellow", "gold"],
  ["light-blue", "purple", "gold"],
  ["bordeaux", "gold", "gold"],
  ["royal-blue", "pink", "silver"],
  ["red", "white", "gold"],
  ["green", "white", "silver"],
  ["navy", "silver", "silver"],
  ["purple", "light-blue", "gold"],
  ["black", "gold", "gold"],
];
const SHAPES: RosetteShape[] = ["classic", "luxury", "flat"];
const PRODUCTS = ["Single rosette, 3 tails", "Luxury rosette, 5 tails", "Flat rosette, 2 tails", "Championship rosette"];

function buildDesigns(count: number, seed: number, named: boolean): SampleDesign[] {
  const r = seeded(seed);
  const names = ["Spring show 2026", "Club championship", "Dressage final", "Hoof & heart cup", "Junior league", "Autumn rally", "Pony games", "Reserve champion", "Christmas cup", "Summer jumping"];
  return Array.from({ length: count }, (_, i) => {
    const [a, b, c] = pick(r, PALETTES);
    const shape = pick(r, SHAPES);
    return {
      id: `${named ? "saved" : "design"}-${i}`,
      name: named ? names[i % names.length]! + (i >= names.length ? ` (${Math.floor(i / names.length) + 1})` : "") : `Design ${count - i}`,
      product: pick(r, PRODUCTS),
      updated: isoDaysAgo(3 + i * 4 + Math.floor(r() * 3)),
      art: { shape, rings: [a, b], tails: [a, b, a], centre: c, tailText: named && r() < 0.6 ? pick(r, ["Hello", "2026", "Winner", "Club"]) : undefined, tailInk: "gold" },
    };
  });
}

let designCache: SampleDesign[] | null = null;
let savedCache: SampleDesign[] | null = null;
/** Designs the customer has ordered or finished in the designer. */
export const sampleDesigns = () => (designCache ??= buildDesigns(26, 7, false));
/** Designs saved in the designer to finish later. */
export const sampleSavedDesigns = () => (savedCache ??= buildDesigns(8, 11, true));

/* ---------- Wishlist and reviews ---------- */

export const sampleWishlist = () => products.slice(0, 4);

export type ReviewStatus = "approved" | "pending";

/** Reviews wait for the shop to approve them before they are published on the product page. */
export const sampleReviews = () => [
  { id: "rev-1", productId: products[0]!.id, rating: 5, date: isoDaysAgo(6), status: "pending" as ReviewStatus, body: "Ordered for our spring show. Colours exactly as on the screen and the riders were delighted." },
  { id: "rev-2", productId: products[3]!.id, rating: 4, date: isoDaysAgo(24), status: "approved" as ReviewStatus, body: "Well made and delivered on time for our show. Would order again." },
  { id: "rev-3", productId: products[1]!.id, rating: 5, date: isoDaysAgo(71), status: "approved" as ReviewStatus, body: "Lovely quality, the gold print on the tails looks great." },
];
