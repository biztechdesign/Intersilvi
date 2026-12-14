import type { Metadata } from "next";
import { LogosView } from "@/concepts/concept-b/account/LogosView";

export const metadata: Metadata = { title: "My logo", robots: { index: false, follow: false } };

export default function Page() {
  return <LogosView />;
}
