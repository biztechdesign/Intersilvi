import type { Money, RosetteArtSpec } from "@/lib/commerce/types";
import { horseProductDetails } from "@/lib/product/mock";
import { sampleDesigns, sampleOrders, sampleReviews, sampleSavedDesigns, sampleWishlist, type OrderStatus, type ReviewStatus, type SampleOrderLine } from "./sample";

/**
 * Account adapter for the records the customer does not enter in My account: orders, designs, wishlist items and reviews
 * come from the commerce backend. PROTOTYPE: each call returns the sample records in ./sample.ts after a short delay, so the
 * loading states are real. Connect each call to its backend endpoint; the views do not change.
 *
 * Profile, addresses, email preferences and logos are different: they are entered in My account itself, so they live in
 * lib/account/store.ts (browser tab only) until a customer API exists.
 */
export interface OrderLineRow {
  productId: string;
  name: string;
  variantId: string;
  variant: string;
  quantity: number;
  unitPrice: Money;
  art?: RosetteArtSpec;
  href: string;
}

export interface OrderRow {
  id: string;
  number: string;
  /** ISO date (YYYY-MM-DD). */
  date: string;
  shipTo: string;
  status: OrderStatus;
  total: Money;
  lines: OrderLineRow[];
  /** Web shop orders can be placed again from My orders; orders taken by phone or email are history only. */
  reorderable: boolean;
}

export interface DesignRow {
  id: string;
  name: string;
  product: string;
  /** ISO date of the last change. */
  updated: string;
  art: RosetteArtSpec;
}

export interface WishlistRow {
  id: string;
  name: string;
  href: string;
  price: Money;
  art?: RosetteArtSpec;
}

export interface ReviewRow {
  id: string;
  product: string;
  href: string;
  art?: RosetteArtSpec;
  status: ReviewStatus;
  rating: number;
  body: string;
  /** ISO date. */
  date: string;
}

export type Loaded<T> = { ok: true; value: T[] } | { ok: false; message: string };

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const SEK = (amount: number): Money => ({ amount, currency: "SEK" });

function toLine(l: SampleOrderLine): OrderLineRow {
  const p = horseProductDetails.find((x) => x.id === l.productId)!;
  const v = p.variants.find((x) => x.id === l.variantId) ?? p.variants[0]!;
  return {
    productId: p.id,
    name: p.name,
    variantId: v.id,
    variant: v.name,
    quantity: l.quantity,
    unitPrice: p.price.unit ?? SEK(0),
    art: { shape: p.art?.shape ?? "classic", rings: v.rings, tails: [v.rings[0], v.rings[1], v.rings[0]], centre: v.previewCentre, centreLabel: p.art?.centreLabel },
    href: p.href,
  };
}

const orders = () => sampleOrders().map((o): OrderRow => ({ id: o.id, number: o.number, date: o.date, shipTo: o.shipTo, status: o.status, total: SEK(o.total), lines: o.lines.map(toLine), reorderable: o.channel === "web" }));

export const accountAdapter = {
  /** Orders placed in the web shop, newest first. */
  async listOrders(): Promise<Loaded<OrderRow>> {
    await wait(300);
    return { ok: true, value: orders().filter((o) => o.reorderable) };
  },
  /** Every order on the customer account, including orders taken by phone or email, newest first. */
  async listOrderHistory(): Promise<Loaded<OrderRow>> {
    await wait(300);
    return { ok: true, value: orders() };
  },
  async listDesigns(): Promise<Loaded<DesignRow>> {
    await wait(300);
    return { ok: true, value: sampleDesigns() };
  },
  async listSavedDesigns(): Promise<Loaded<DesignRow>> {
    await wait(300);
    return { ok: true, value: sampleSavedDesigns() };
  },
  async listWishlist(): Promise<Loaded<WishlistRow>> {
    await wait(300);
    return {
      ok: true,
      value: sampleWishlist().map((p) => {
        const v = p.variants[0]!;
        return { id: p.id, name: p.name, href: p.href, price: p.price.unit ?? SEK(0), art: { shape: p.art?.shape ?? "classic", rings: v.rings, tails: [v.rings[0], v.rings[1], v.rings[0]], centre: v.previewCentre, centreLabel: p.art?.centreLabel } };
      }),
    };
  },
  async listReviews(): Promise<Loaded<ReviewRow>> {
    await wait(300);
    return {
      ok: true,
      value: sampleReviews().map((r) => {
        const p = horseProductDetails.find((x) => x.id === r.productId)!;
        const v = p.variants[0]!;
        return { id: r.id, product: p.name, href: p.href, art: { shape: p.art?.shape ?? "classic", rings: v.rings, tails: [v.rings[0], v.rings[1], v.rings[0]], centre: v.previewCentre, centreLabel: p.art?.centreLabel }, status: r.status, rating: r.rating, body: r.body, date: r.date };
      }),
    };
  },
};
