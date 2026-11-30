import type { Order, Outcome, PaymentMethod, PlaceOrderInput, ShippingMethod } from "./types";

/**
 * Checkout adapter: the only thing the checkout UI talks to.
 *
 * NOTHING IS CONNECTED. There is no shipping-rate service, payment gateway or order API in this prototype, so:
 *  - delivery methods and payment methods are reported as "not_connected" (the UI shows that honestly), and
 *  - placeOrder never succeeds: no order is created, nothing is charged, nothing is sent.
 * For layout review only, adding ?preview=methods to the checkout address returns SAMPLE methods (marked as such on the
 * page). They are not real rates or payment options, and placing an order still fails.
 *
 * Backend contracts needed to connect this (see docs/CHECKOUT.md): shipping methods for a destination and cart; payment methods
 * for the customer and cart; order creation with an idempotency key, returning the order and its payment status; payment provider
 * hosted fields or redirect with a server-verified callback.
 */
export interface CheckoutAdapter {
  listShippingMethods(country: string, postalCode: string): Promise<Outcome<ShippingMethod[]>>;
  listPaymentMethods(): Promise<Outcome<PaymentMethod[]>>;
  placeOrder(input: PlaceOrderInput): Promise<Outcome<Order>>;
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const notConnected = (what: string) => ({ ok: false as const, code: "not_connected" as const, message: what });
const previewing = () => typeof window !== "undefined" && new URLSearchParams(window.location.search).get("preview") === "methods";

export const checkoutAdapter: CheckoutAdapter = {
  async listShippingMethods() {
    await wait(500);
    if (previewing())
      return {
        ok: true,
        value: [
          { id: "sample-standard", name: "Sample standard delivery", description: "Sample text for layout review" },
          { id: "sample-express", name: "Sample express delivery", description: "Sample text for layout review" },
        ],
      };
    return notConnected("Delivery methods aren't connected yet.");
  },
  async listPaymentMethods() {
    await wait(500);
    if (previewing()) return { ok: true, value: [{ id: "sample-pay", name: "Sample payment method", description: "Sample text for layout review" }] };
    return notConnected("Payment methods aren't connected yet.");
  },
  async placeOrder() {
    await wait(700);
    return notConnected("Ordering isn't connected in this prototype. Nothing was sent, charged or saved.");
  },
};
