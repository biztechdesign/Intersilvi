import type { Metadata } from "next";
import { ManageSubaccountsView } from "@/concepts/concept-b/account/SubaccountsView";

export const metadata: Metadata = { title: "Manage subaccounts", robots: { index: false, follow: false } };

export default function Page() {
  return <ManageSubaccountsView />;
}
