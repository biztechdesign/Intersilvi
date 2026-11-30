import type { Metadata } from "next";
import { AddressesView } from "@/concepts/concept-b/account/AddressesView";

export const metadata: Metadata = { title: "Address book", robots: { index: false, follow: false } };

export default function Page() {
  return <AddressesView />;
}
