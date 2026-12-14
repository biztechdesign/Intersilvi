import type { Metadata } from "next";
import { Breadcrumbs, Icon } from "@/design-system";
import { HOME } from "@/concepts/concept-b/base";
import { QuickOrderPage } from "@/concepts/concept-b/quickorder/QuickOrderPage";

export const metadata: Metadata = { title: "Quick order" };

export default function QuickOrder() {
  return (
    <div className="ds-container grid gap-6 py-6 lg:py-8">
      <Breadcrumbs items={[{ label: "Home", href: HOME }, { label: "Quick order" }]} />
      <div className="-mt-2 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-h1">Quick order</h1>
          <p className="mt-2 text-body text-fg-secondary">Add products, choose colour and pattern for each part, customise, and add everything to your cart.</p>
        </div>
        <p className="flex items-center gap-2 rounded-md border border-line bg-surface-alt px-3 py-2 text-body-sm text-fg">
          <Icon name="bag" size={18} className="flex-none text-fg-secondary" />
          The products go into your regular cart. You complete the order at checkout as usual.
        </p>
      </div>
      <QuickOrderPage />
    </div>
  );
}
