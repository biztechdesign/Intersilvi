import type { Order, Outcome, PaymentMethod, PickupPoint, PlaceOrderInput, ShippingMethod } from "./types";

/**
 * Checkout adapter: the only thing the checkout UI talks to.
 *
 * NO BACKEND IS CONNECTED. Until Magento is wired in, MODE is "sample": the adapter returns SAMPLE delivery methods, pickup
 * points and payment methods shaped like the live store's (DHL Service Point, DHL Home Delivery, DHL Parcel Connect, Stripe),
 * so the client can review the design. The page shows a "sample data" banner while MODE is "sample". placeOrder never
 * succeeds: no order is created, nothing is charged, nothing is sent.
 *
 * To integrate: replace the bodies below with the backend calls, set MODE to "live", and delete the SAMPLE_* constants.
 * The page only depends on the CheckoutAdapter interface and the types, so it does not change.
 *
 * Backend contracts needed (see docs/CHECKOUT.md): shipping methods for a destination and cart; pickup points for a pickup
 * method and postal code; payment methods for the customer and cart; order creation with an idempotency key, returning the
 * order and its payment status; payment provider hosted fields or redirect with a server-verified callback.
 */
export interface CheckoutAdapter {
  /** "sample" while the data below is placeholder data for design review; "live" once a backend is connected. */
  readonly mode: "sample" | "live";
  listShippingMethods(country: string, postalCode: string): Promise<Outcome<ShippingMethod[]>>;
  listPickupPoints(methodId: string, country: string, postalCode: string): Promise<Outcome<PickupPoint[]>>;
  listPaymentMethods(): Promise<Outcome<PaymentMethod[]>>;
  placeOrder(input: PlaceOrderInput): Promise<Outcome<Order>>;
}

const MODE: CheckoutAdapter["mode"] = "sample";

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const notConnected = (what: string) => ({ ok: false as const, code: "not_connected" as const, message: what });

/* ---- SAMPLE data for design review only. Delete when the backend is connected. ---- */

const SAMPLE_SHIPPING: ShippingMethod[] = [
  { id: "dhl-service-point", name: "DHL Service Point", description: "Collect at a DHL pickup point near you.", price: { amount: 95, currency: "SEK" }, pickup: true, notify: ["sms", "email"] },
  { id: "dhl-home", name: "DHL Home Delivery", description: "Delivered to the shipping address.", price: { amount: 350, currency: "SEK" } },
  { id: "dhl-business", name: "DHL Parcel Connect Plus To Business", description: "Delivered to a business address during office hours.", price: { amount: 350, currency: "SEK" } },
];

const SAMPLE_PICKUP: PickupPoint[] = [
  { id: "pp-1", name: "ICA Supermarket Osby", address: "Västra Storgatan 21, Osby" },
  { id: "pp-2", name: "Sample pickup point B", address: "Sample street 2, Osby" },
  { id: "pp-3", name: "Sample parcel locker C", address: "Sample street 3, Osby" },
];

const SAMPLE_PAYMENT: PaymentMethod[] = [
  { id: "stripe", name: "Pay online with Stripe", description: "Card payment on Stripe's secure page after you place the order." },
];

export const checkoutAdapter: CheckoutAdapter = {
  mode: MODE,
  async listShippingMethods() {
    await wait(500);
    return MODE === "sample" ? { ok: true, value: SAMPLE_SHIPPING } : notConnected("Delivery methods aren't connected yet.");
  },
  async listPickupPoints() {
    await wait(600);
    return MODE === "sample" ? { ok: true, value: SAMPLE_PICKUP } : notConnected("Pickup points aren't connected yet.");
  },
  async listPaymentMethods() {
    await wait(500);
    return MODE === "sample" ? { ok: true, value: SAMPLE_PAYMENT } : notConnected("Payment methods aren't connected yet.");
  },
  async placeOrder() {
    await wait(700);
    return notConnected("Ordering isn't connected in this prototype. Nothing was sent, charged or saved.");
  },
};
