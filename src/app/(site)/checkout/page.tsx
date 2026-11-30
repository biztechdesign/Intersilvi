import type { Metadata } from "next";
import { CheckoutPage } from "@/concepts/concept-b/checkout/CheckoutPage";

/** Checkout is private to the customer's session, so it is kept out of search indexes. */
export const metadata: Metadata = { title: "Checkout", robots: { index: false, follow: false } };

export default function Page() {
  return <CheckoutPage />;
}
