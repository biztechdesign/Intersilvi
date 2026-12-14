import type { Metadata } from "next";
import { OrderHistoryView } from "@/concepts/concept-b/account/RecordViews";

export const metadata: Metadata = { title: "Order history", robots: { index: false, follow: false } };

export default function Page() {
  return <OrderHistoryView />;
}
