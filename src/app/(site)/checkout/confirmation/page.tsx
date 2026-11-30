import type { Metadata } from "next";
import { ConfirmationView } from "@/concepts/concept-b/checkout/ConfirmationView";

export const metadata: Metadata = { title: "Order confirmation", robots: { index: false, follow: false } };

export default function Page() {
  return <ConfirmationView />;
}
