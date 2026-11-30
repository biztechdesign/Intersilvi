import type { Money } from "@/lib/commerce/types";

/**
 * Account adapter for the records the prototype cannot create. Orders, designs, wishlist items and reviews all come from the
 * commerce backend. Ordering is not connected here, the designer is a separate application and the wishlist heart is not
 * persisted, so each list is genuinely empty and says so. Connect each call to its backend endpoint; the views do not change.
 *
 * Profile, addresses, email preferences and logos are different: they are entered in My account itself, so they live in
 * lib/account/store.ts (browser tab only) until a customer API exists.
 */
export interface OrderRow {
  id: string;
  number: string;
  date: string;
  status: "active" | "completed" | "cancelled";
  statusLabel: string;
  total: Money;
  items: number;
}

export interface DesignRow {
  id: string;
  name: string;
  product: string;
  updated: string;
  status: "draft" | "completed";
  href: string;
}

export interface WishlistRow {
  id: string;
  name: string;
  href: string;
}

export interface ReviewRow {
  id: string;
  product: string;
  rating: number;
  body: string;
  date: string;
}

export type Loaded<T> = { ok: true; value: T[] } | { ok: false; message: string };

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export const accountAdapter = {
  async listOrders(): Promise<Loaded<OrderRow>> {
    await wait(300);
    return { ok: true, value: [] };
  },
  async listDesigns(): Promise<Loaded<DesignRow>> {
    await wait(300);
    return { ok: true, value: [] };
  },
  async listWishlist(): Promise<Loaded<WishlistRow>> {
    await wait(300);
    return { ok: true, value: [] };
  },
  async listReviews(): Promise<Loaded<ReviewRow>> {
    await wait(300);
    return { ok: true, value: [] };
  },
};
