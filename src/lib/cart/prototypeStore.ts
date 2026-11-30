import type { Cart, CartLine, DiscountState } from "./types";

/**
 * PROTOTYPE persistence for items added from listing pages: this browser tab only (sessionStorage), never a server.
 * The cart page merges them into the mock cart. A real storefront replaces this with its cart API.
 */
const KEY = "silvi-prototype-cart";
export const CART_EVENT = "silvi-cart-change";

export function readAdded(): CartLine[] {
  try {
    return JSON.parse(window.sessionStorage.getItem(KEY) ?? "[]") as CartLine[];
  } catch {
    return [];
  }
}

export function writeAdded(lines: CartLine[]) {
  window.sessionStorage.setItem(KEY, JSON.stringify(lines));
  window.dispatchEvent(new Event(CART_EVENT));
}

export const addedCount = () => readAdded().reduce((n, l) => n + l.quantity, 0);

/**
 * PROTOTYPE: the cart as the customer left it (quantities, removals, logos, requested delivery, discount), so checkout
 * reads the same cart the customer built. This browser tab only. A real storefront reads the cart from its API.
 */
const SNAP = "silvi-prototype-cart-snapshot";
export interface CartSnapshot {
  cart: Cart;
  discount: DiscountState | null;
}

export function readSnapshot(): CartSnapshot | null {
  try {
    const raw = window.sessionStorage.getItem(SNAP);
    return raw ? (JSON.parse(raw) as CartSnapshot) : null;
  } catch {
    return null;
  }
}

export function writeSnapshot(s: CartSnapshot) {
  try {
    window.sessionStorage.setItem(SNAP, JSON.stringify(s));
    window.dispatchEvent(new Event(CART_EVENT));
  } catch {
    /* Storage unavailable: the cart simply is not remembered. */
  }
}
