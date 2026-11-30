import type { Metadata } from "next";
import { Dashboard } from "@/concepts/concept-b/account/Dashboard";

export const metadata: Metadata = { title: "My account", robots: { index: false, follow: false } };

export default function Page() {
  return <Dashboard />;
}
