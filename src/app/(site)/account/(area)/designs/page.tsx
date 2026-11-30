import type { Metadata } from "next";
import { DesignsView } from "@/concepts/concept-b/account/RecordViews";

export const metadata: Metadata = { title: "My designs", robots: { index: false, follow: false } };

export default function Page() {
  return <DesignsView />;
}
