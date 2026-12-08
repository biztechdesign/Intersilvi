import type { Metadata } from "next";
import { Breadcrumbs, Icon } from "@/design-system";
import { HOME } from "@/concepts/concept-b/base";
import { QuickOrderPage } from "@/concepts/concept-b/quickorder/QuickOrderPage";

export const metadata: Metadata = { title: "Quickorder" };

export default function Quickorder() {
  return (
    <div className="ds-container grid gap-6 py-6 lg:gap-8 lg:py-8">
      <Breadcrumbs items={[{ label: "Home", href: HOME }, { label: "Quickorder" }]} />
      <div className="-mt-2 grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,30rem)] lg:items-end lg:gap-10">
        <div>
          <h1 className="text-h1">Quickorder</h1>
          <p className="mt-2 max-w-[60ch] text-body text-fg-secondary">
            Build your whole order on one page: add products, choose the colours, logo, texts and extras for each line, then add everything to your cart at once.
          </p>
        </div>
        <p className="flex items-start gap-3 rounded-md bg-status-warning-surface px-4 py-3 text-body-sm text-fg">
          <Icon name="bag" size={20} className="mt-0.5 flex-none" />
          The products go to your regular shopping cart. You complete the order at checkout as usual.
        </p>
      </div>
      <QuickOrderPage />
    </div>
  );
}
