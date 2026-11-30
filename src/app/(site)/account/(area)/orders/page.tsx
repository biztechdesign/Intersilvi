import type { Metadata } from "next";
import { OrdersView } from "@/concepts/concept-b/account/RecordViews";

export const metadata: Metadata = { title: "My orders", robots: { index: false, follow: false } };

export default function Page() {
  return <OrdersView />;
}
