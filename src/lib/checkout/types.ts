import type { Money } from "@/lib/commerce/types";
import type { CartLine } from "@/lib/cart/types";

/** Checkout domain types. Platform-neutral: a real commerce backend maps into these through the CheckoutAdapter. */

export interface Address {
  firstName: string;
  lastName: string;
  organisation: string;
  phone: string;
  street: string;
  postalCode: string;
  city: string;
  country: string;
  region: string;
}

export interface ShippingMethod {
  id: string;
  name: string;
  description?: string;
  /** From the backend. Absent for sample methods in the layout preview. */
  price?: Money;
  /** Estimated delivery text from the backend, when it has one. */
  estimate?: string;
  /** The customer chooses a pickup point for this method (e.g. DHL Service Point); list them with listPickupPoints. */
  pickup?: boolean;
  /** Contact details the carrier needs to notify the customer, e.g. SMS and email for a pickup point. */
  notify?: ("sms" | "email")[];
}

/** A carrier pickup location near the delivery postal code. */
export interface PickupPoint {
  id: string;
  name: string;
  address: string;
}

export interface PaymentMethod {
  id: string;
  name: string;
  description?: string;
}

/** Everything the backend needs to create the order. Payment details are never part of it: the provider's hosted flow handles them. */
export interface PlaceOrderInput {
  email: string;
  shipping: Address;
  /** "same" when the billing address is the shipping address. */
  billing: Address | "same";
  vatNumber?: string;
  shippingMethodId: string;
  /** Set when the shipping method is a pickup method. */
  pickupPointId?: string;
  /** Carrier notification contacts, when the shipping method asks for them. */
  notify?: { sms?: string; email?: string };
  paymentMethodId: string;
  /** YYYY-MM-DD, a request and not a promise. */
  requestedDelivery?: string;
  lines: CartLine[];
  termsAccepted: true;
  /** Sent with the request so a repeated submission cannot create a second order. */
  idempotencyKey: string;
}

export type OrderStatus = "confirmed" | "payment-pending" | "payment-failed";

export interface Order {
  number: string;
  status: OrderStatus;
  email: string;
  lines: CartLine[];
  totalExclVat: Money;
  requestedDelivery?: string;
}

export type CheckoutError = "not_connected" | "payment_declined" | "authentication_required" | "unavailable" | "server_error";
export type Outcome<T> = { ok: true; value: T } | { ok: false; code: CheckoutError; message: string };
