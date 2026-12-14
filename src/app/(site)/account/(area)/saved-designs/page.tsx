import type { Metadata } from "next";
import { SavedDesignsView } from "@/concepts/concept-b/account/RecordViews";

export const metadata: Metadata = { title: "My saved designs", robots: { index: false, follow: false } };

export default function Page() {
  return <SavedDesignsView />;
}
