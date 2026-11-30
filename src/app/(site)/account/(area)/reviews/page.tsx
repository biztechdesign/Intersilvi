import type { Metadata } from "next";
import { ReviewsView } from "@/concepts/concept-b/account/RecordViews";

export const metadata: Metadata = { title: "Reviews", robots: { index: false, follow: false } };

export default function Page() {
  return <ReviewsView />;
}
