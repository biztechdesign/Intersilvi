import type { Metadata } from "next";
import { SubscriptionView } from "@/concepts/concept-b/account/ProfileViews";

export const metadata: Metadata = { title: "Subscription", robots: { index: false, follow: false } };

export default function Page() {
  return <SubscriptionView />;
}
