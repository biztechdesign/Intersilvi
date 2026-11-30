"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Accordion, Icon, Panel, SpecList, Tabs, type IconName } from "@/design-system";
import { printColours } from "@/lib/cart/motifs";
import type { LogoSource } from "@/lib/cart/types";
import type { StockProductDetail } from "@/lib/product/types";
import { PendingFact } from "../components/PendingFact";

const SOURCE_TEXT: Record<LogoSource, string> = {
  motif: "pick a motif from our motif library",
  "saved-logo": "use one of the logos saved to your account",
  upload: "upload your own logo file",
};

const listText = (items: string[]) => (items.length < 2 ? (items[0] ?? "") : `${items.slice(0, -1).join(", ")} or ${items.at(-1)}`);

/** Print colours the cart can apply today, read from the cart's own data so this text never promises more. */
const supportedPrintColours = () => listText(printColours.filter((c) => c.supported).map((c) => c.name));

/** "Add your logo in the cart": what the cart's logo/motif step offers for this product. Shown only for products that take a logo. */
export function LogoGuidance({ product }: { product: StockProductDetail }) {
  const { logo } = product.rules;
  if (!logo.accepted) return null;
  return (
    <Panel as="aside" variant="filled" padding="sm" className="flex flex-wrap items-center gap-x-4 gap-y-3 sm:flex-nowrap">
      <Icon name="info" size={32} className="flex-none text-fg-link" />
      <div className="min-w-0 flex-1 basis-[12rem]">
        <h2 id="logo-guidance-title" className="text-h6 text-fg-link">
          You add your logo in the cart
        </h2>
        <p className="mt-1 text-body-sm text-fg-secondary">
          This is a stock rosette and you can easily add your own logo in the centre when you have added the product to the cart.
        </p>
      </div>
      <button
        type="button"
        className="flex flex-none items-center gap-2 rounded-md px-2 py-1.5 text-left text-fg-link hover:bg-surface focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
        onClick={() => {
          window.dispatchEvent(new CustomEvent("pdp:show-tab", { detail: "logo" }));
          document.getElementById("info-title")?.scrollIntoView({ behavior: "smooth", block: "start" });
        }}
      >
        <span className="grid text-body-sm leading-tight">
          <span className="font-bold underline underline-offset-2">How it works</span>
          <span className="text-caption text-fg-secondary">(Read our guide)</span>
        </span>
      </button>
    </Panel>
  );
}

function Fact({ icon, label, children, className, highlight }: { icon: IconName; label: string; children: ReactNode; className?: string; highlight?: boolean }) {
  return (
    <div className={`flex min-w-0 items-center gap-3 px-5 py-4 ${highlight ? "bg-status-warning-surface" : "bg-surface"} ${className ?? ""}`}>
      <Icon name={icon} size={24} className="flex-none text-fg-secondary" />
      <div className="min-w-0">
        <dt className="text-label text-fg-secondary">{label}</dt>
        <dd className="m-0 mt-0.5 text-body-sm font-semibold text-fg">{children}</dd>
      </div>
    </div>
  );
}

/** Specifications and production: the facts a buyer checks first, as one divided grid. Everything else is in the Specifications tab. */
export function ProductionFacts({ product }: { product: StockProductDetail }) {
  const production = product.availability?.productionTime ?? {
    status: "unconfirmed" as const,
    value: "7 working days",
    note: "Stock lead time from the homepage content; not yet confirmed per product.",
  };
  const madeToOrder = { status: "unconfirmed" as const, value: "Produced after your order", note: "Not yet confirmed for stock rosettes." };
  return (
    <section aria-labelledby="facts-title">
      <h2 id="facts-title" className="sr-only">
        Specifications and production
      </h2>
      <dl className="m-0 grid grid-cols-1 gap-px overflow-hidden rounded-lg border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
        <Fact icon="diameter" label="Diameter">
          <span className="ds-numeric">Ø {product.diameterCm} cm</span>
        </Fact>
        <Fact icon="length" label="Total length">
          <span className="ds-numeric">{product.lengthCm} cm</span>
        </Fact>
        <Fact icon="bookmark" label="Ribbon length">
          {product.ribbonLength ? <PendingFact fact={product.ribbonLength} /> : "–"}
        </Fact>
        <Fact icon="widths" label="Ribbon widths">
          {product.ribbonWidths ? <PendingFact fact={product.ribbonWidths} /> : "–"}
        </Fact>
        <Fact icon="barcode" label="Article number">
          <span className="ds-numeric">{product.articleNumber}</span>
        </Fact>
        <Fact icon="box" label="Made to order">
          <PendingFact fact={madeToOrder} />
        </Fact>
        <div className="flex min-w-0 items-center gap-4 bg-status-warning-surface px-5 py-4 sm:col-span-2">
          <Icon name="calendar" size={32} className="flex-none text-fg" />
          <div className="min-w-0">
            <dt className="text-label text-fg-secondary">Production time</dt>
            <dd className="m-0 mt-0.5 text-h4 text-fg">
              <PendingFact fact={production} />
            </dd>
            <p className="text-body-sm text-fg-secondary">Monday–Friday, weekends excluded</p>
          </div>
        </div>
      </dl>
    </section>
  );
}

/** Product information, Delivery, Logo and Specifications: tabs from 768px, an accordion on phones (RESPONSIVE-GUIDELINES). */
export function InfoTabs({ product }: { product: StockProductDetail }) {
  /* "How it works" in the logo note opens the Logo tab: the tabs remount on the requested tab. */
  const [open, setOpen] = useState<{ id: string; n: number }>({ id: "information", n: 0 });
  useEffect(() => {
    const on = (e: Event) => setOpen((o) => ({ id: String((e as CustomEvent).detail), n: o.n + 1 }));
    window.addEventListener("pdp:show-tab", on);
    return () => window.removeEventListener("pdp:show-tab", on);
  }, []);
  const items = [
    {
      id: "information",
      label: "Product information",
      content: (
        <div className="grid max-w-body gap-3 text-body text-fg">
          {product.description.map((p) => (
            <p key={p}>{p}</p>
          ))}
        </div>
      ),
    },
    {
      id: "delivery",
      label: "Delivery",
      content: (
        <ul className="grid max-w-body list-disc gap-2 pl-5 text-body text-fg-secondary">
          {product.delivery.map((d) => (
            <li key={d}>{d}</li>
          ))}
        </ul>
      ),
    },
    ...(product.rules.logo.accepted
      ? [
          {
            id: "logo",
            label: "Logo",
            content: (
              <ol className="grid max-w-body list-decimal gap-2 pl-5 text-body text-fg-secondary">
                <li>Add the rosette to your cart with the colours you want.</li>
                <li>In the cart, open “Choose logo / motif” on that line and {listText(product.rules.logo.sources.map((s) => SOURCE_TEXT[s]))}.</li>
                <li>Choose the print colour: {supportedPrintColours()}.</li>
                <li>Each cart line keeps its own logo, so different colour sets can carry different logos.</li>
              </ol>
            ),
          },
        ]
      : []),
    { id: "specifications", label: "Specifications", content: <SpecList items={product.specs} className="max-w-body !border-t-0" /> },
  ];
  return (
    <section aria-labelledby="info-title">
      <h2 id="info-title" className="sr-only">
        About this rosette
      </h2>
      {/* The shared tab list overflows by 1px vertically (its tabs overlap the border), which shows a scrollbar on
          Windows. The four tabs fit from 768px, so its scrollbar is hidden here; the list itself is unchanged. */}
      <div className="hidden md:block [&_[role=tablist]]:gap-8 [&_[role=tablist]]:[scrollbar-width:none] [&_[role=tab]]:px-0">
        <Tabs key={open.n} items={items} label="About this rosette" defaultId={open.id} />
      </div>
      <div className="md:hidden">
        <Accordion items={items.map((i, n) => ({ id: i.id, title: i.label, content: i.content, defaultOpen: n === 0 }))} />
      </div>
    </section>
  );
}
