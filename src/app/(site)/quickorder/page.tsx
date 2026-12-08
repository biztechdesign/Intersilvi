import type { Metadata } from "next";
import { Breadcrumbs } from "@/design-system";
import { HOME } from "@/concepts/concept-b/base";
import { QuickOrderPage } from "@/concepts/concept-b/quickorder/QuickOrderPage";

export const metadata: Metadata = { title: "Quick order" };

export default function QuickOrder() {
  return (
    <div className="ds-container grid gap-6 py-6 lg:py-8">
      <Breadcrumbs items={[{ label: "Home", href: HOME }, { label: "Quick order" }]} />
      <div className="-mt-2">
        <h1 className="text-h1">Quick order</h1>
        <p className="mt-2 text-body text-fg-secondary">Add and customise multiple products in one place.</p>
      </div>
      <QuickOrderPage />
    </div>
  );
}
