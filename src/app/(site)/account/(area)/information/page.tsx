import type { Metadata } from "next";
import { InformationView } from "@/concepts/concept-b/account/ProfileViews";

export const metadata: Metadata = { title: "Account information", robots: { index: false, follow: false } };

export default function Page() {
  return <InformationView />;
}
