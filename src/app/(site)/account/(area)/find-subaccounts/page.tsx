import type { Metadata } from "next";
import { FindSubaccountsView } from "@/concepts/concept-b/account/SubaccountsView";

export const metadata: Metadata = { title: "Find subaccounts", robots: { index: false, follow: false } };

export default function Page() {
  return <FindSubaccountsView />;
}
