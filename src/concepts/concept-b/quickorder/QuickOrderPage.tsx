"use client";

import { useId, useMemo, useState, type KeyboardEvent } from "react";
import { useRouter } from "next/navigation";
import { Alert, Button, Dialog, Icon, IconButton, StateMessage, TextInput, cx, useToast } from "@/design-system";
import { RosetteArt } from "@/components/art/RosetteArt";
import { RosetteSwatch } from "@/components/art/RosetteSwatch";
import { cartAdapter } from "@/lib/cart/adapter";
import { lineTotal } from "@/lib/cart/totals";
import type { CartLine } from "@/lib/cart/types";
import type { RosetteArtSpec } from "@/lib/commerce/types";
import { formatMoney } from "@/lib/format";
import type { StockProductDetail } from "@/lib/product/types";
import { BASE } from "../base";
import { ColoursCell, ExtrasCell, LogoCell, TextsCell } from "./LineCells";
import { CUTS, TASSELS, catalogue, priceOf, missingFor, newLine, productOf, searchCatalogue, type QuickLine } from "./model";

/** Desktop columns: #, product, colours, logo, texts, extras, quantity, subtotal, remove. Below 1280px each line is a card. */
const COLS = "xl:grid-cols-[2rem_minmax(12rem,1.5fr)_minmax(10rem,1.25fr)_minmax(8.5rem,1fr)_minmax(6.5rem,0.75fr)_minmax(6.5rem,0.75fr)_5.5rem_6.5rem_2.75rem]";

/** Short stable hash, so lines with the same configuration merge in the cart and any difference stays a separate line. */
function hash(s: string) {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = (h * 33) ^ s.charCodeAt(i);
  return (h >>> 0).toString(36);
}

function toCartLine(line: QuickLine): CartLine {
  const p = productOf(line);
  const v = p.variants.find((x) => x.id === line.variantId)!;
  const c = p.centreColours.find((x) => x.id === line.centreId);
  const specs = [`Ø ${p.diameterCm} cm`, `Length ${p.lengthCm} cm`, ...(c ? [`Centre disc: ${c.name}`] : [])];
  if (line.texts.length) specs.push(`Texts: ${line.texts.length} (${line.texts.slice(0, 2).join(", ")}${line.texts.length > 2 ? ", …" : ""})`);
  if (line.tassel !== "none") specs.push(`Tassel: ${TASSELS.find((t) => t.id === line.tassel)!.name}`);
  if (line.cut !== "v-cut") specs.push(`Ribbon cut: ${CUTS.find((x) => x.id === line.cut)!.name}`);
  const key = hash([line.texts.join("|"), line.tassel, line.cut, line.logo?.label ?? "", line.logo?.colour ?? ""].join("#"));
  return {
    id: `qo-${p.id}-${v.id}-${c?.id ?? "none"}-${key}`,
    quantity: line.quantity,
    unitPrice: priceOf(p),
    logo: line.logo,
    product: {
      articleNumber: p.articleNumber,
      name: p.name,
      kind: "rosette",
      href: p.href,
      specs,
      variant: v.name,
      art: { shape: p.art?.shape ?? "classic", rings: v.rings, tails: [v.rings[0], v.rings[1], v.rings[0]], centre: c?.ribbon ?? v.previewCentre, centreLabel: p.art?.centreLabel },
      acceptsLogo: p.rules.logo.accepted,
      logoColourCompatible: true,
      minQuantity: p.rules.quantity.min,
      maxQuantity: p.rules.quantity.max,
    },
    configuration: { productId: p.id, variantId: v.id, variantName: v.name, centreColourId: c?.id, centreColourName: c?.name, sku: p.articleNumber },
  };
}

/** PROTOTYPE starting lines, so the page shows a filled and an unfinished line for review. */
function seedLines(): QuickLine[] {
  const a = { ...newLine(catalogue[0]!.id), variantId: "blue-yellow", centreId: "gold", texts: ["Class 1 – Novice", "Class 2 – Elementary", "Class 3 – Medium"], quantityFromTexts: true, quantity: 3, tassel: "gold" as const };
  const b = { ...newLine(catalogue[5]!.id), quantity: 10 };
  return [a, b];
}

/** Search the catalogue by name or article number; Enter or a click adds the product as a new line. */
const SEARCH_ID = "quickorder-search";
const focusSearch = () => document.getElementById(SEARCH_ID)?.focus();

function ProductSearch({ onPick }: { onPick: (p: StockProductDetail) => void }) {
  const id = SEARCH_ID;
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const results = useMemo(() => searchCatalogue(query), [query]);
  const show = open && query.trim().length > 0;

  function pick(p: StockProductDetail) {
    onPick(p);
    setQuery("");
    setOpen(false);
    setActive(0);
    focusSearch();
  }

  function onKey(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      setOpen(true);
      if (results.length) setActive((i) => (i + (e.key === "ArrowDown" ? 1 : -1) + results.length) % results.length);
    } else if (e.key === "Enter") {
      e.preventDefault();
      const r = results[active];
      if (r) pick(r);
      else setOpen(true);
    } else if (e.key === "Escape") setOpen(false);
  }

  return (
    <div className="grid gap-2">
      <label htmlFor={id} className="text-label text-fg">
        Search and add products
      </label>
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative min-w-0 flex-1 sm:max-w-xl">
          <Icon name="search" size={20} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-fg-secondary" />
          <TextInput
            id={id}
            role="combobox"
            aria-expanded={show}
            aria-controls={`${id}-list`}
            aria-autocomplete="list"
            aria-activedescendant={show && results[active] ? `${id}-opt-${active}` : undefined}
            autoComplete="off"
            placeholder="Article number or product name…"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setOpen(true);
              setActive(0);
            }}
            onKeyDown={onKey}
            onFocus={() => setOpen(true)}
            onBlur={() => setOpen(false)}
            className="!pl-12"
          />
          {show ? (
            <ul id={`${id}-list`} role="listbox" aria-label="Matching products" className="absolute inset-x-0 top-full z-20 mt-1 max-h-80 overflow-y-auto rounded-md border border-line bg-surface py-1 shadow-lg">
              {results.length ? (
                results.map((p, i) => (
                  <li
                    key={p.id}
                    id={`${id}-opt-${i}`}
                    role="option"
                    aria-selected={i === active}
                    onMouseDown={(e) => e.preventDefault()}
                    onMouseEnter={() => setActive(i)}
                    onClick={() => pick(p)}
                    className={cx("flex cursor-pointer items-center gap-3 px-3 py-2", i === active && "bg-surface-alt")}
                  >
                    <RosetteSwatch spec={{ shape: p.art?.shape ?? "classic", rings: p.variants[0]!.rings, tails: [p.variants[0]!.rings[0], p.variants[0]!.rings[1], p.variants[0]!.rings[0]], centre: p.variants[0]!.previewCentre, centreLabel: p.art?.centreLabel }} className="h-9 w-9" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-body-sm font-semibold text-fg">{p.name}</span>
                      <span className="ds-numeric block text-caption text-fg-secondary">
                        {p.articleNumber} · Ø {p.diameterCm} cm
                      </span>
                    </span>
                    <span className="ds-numeric flex-none text-body-sm font-semibold text-fg">{formatMoney(priceOf(p))}</span>
                  </li>
                ))
              ) : (
                <li role="option" aria-selected={false} aria-disabled="true" className="px-4 py-3 text-body-sm text-fg-secondary">
                  No product matches “{query.trim()}”.
                </li>
              )}
            </ul>
          ) : null}
        </div>
        <Button
          variant="primary"
          iconStart="plus"
          onClick={() => {
            const r = results[active];
            if (r) pick(r);
            else {
              setOpen(true);
              focusSearch();
            }
          }}
        >
          Add product
        </Button>
      </div>
      <p className="text-body-sm text-fg-secondary">Try “dressage”, “clear round” or an article number such as PROTO-05.</p>
    </div>
  );
}

const cellLabel = "mb-1.5 block text-label text-fg-secondary xl:sr-only";

function LineRow({ line, index, showErrors, update, remove }: { line: QuickLine; index: number; showErrors: boolean; update: (patch: Partial<QuickLine>) => void; remove: () => void }) {
  const qid = useId();
  const p = productOf(line);
  const v = p.variants.find((x) => x.id === line.variantId) ?? p.variants[0]!;
  const c = p.centreColours.find((x) => x.id === line.centreId);
  const art: RosetteArtSpec = { shape: p.art?.shape ?? "classic", rings: v.rings, tails: [v.rings[0], v.rings[1], v.rings[0]], centre: c?.ribbon ?? v.previewCentre, centreLabel: p.art?.centreLabel };
  const incomplete = missingFor(line).length > 0;
  return (
    <li aria-label={`Line ${index + 1}: ${p.name}`} className={cx("relative grid gap-4 border-b border-line px-4 py-5 sm:px-6 xl:items-center xl:gap-3 xl:py-4", COLS, showErrors && incomplete && "bg-status-error-surface")}>
      <span aria-hidden="true" className="ds-numeric hidden h-7 w-7 place-items-center rounded-full bg-surface-inverse text-caption font-bold text-fg-inverse xl:grid">
        {index + 1}
      </span>

      {/* Product */}
      <div className="flex min-w-0 items-center gap-3 pr-12 xl:pr-0">
        <span aria-hidden="true" className="ds-numeric grid h-7 w-7 flex-none place-items-center rounded-full bg-surface-inverse text-caption font-bold text-fg-inverse xl:hidden">
          {index + 1}
        </span>
        <span className="grid h-14 w-14 flex-none place-items-center overflow-hidden rounded-md bg-surface-sunken p-1">
          <RosetteArt spec={art} className="h-full w-auto" />
        </span>
        <span className="min-w-0">
          <a href={`${BASE}${p.href}`} className="block truncate text-body-sm font-semibold text-fg no-underline hover:underline">
            {p.name}
          </a>
          <span className="ds-numeric block text-caption text-fg-secondary">Item no: {p.articleNumber}</span>
          <span className="ds-numeric block text-caption font-semibold text-fg">{formatMoney(priceOf(p))} / piece</span>
        </span>
      </div>

      {/* Configuration cells: a 2- or 4-column grid on cards, the table's own columns from 1280px. */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 xl:contents">
        <div className="col-span-2 min-w-0 lg:col-span-1">
          <span className={cellLabel}>Colours</span>
          <ColoursCell line={line} update={update} showErrors={showErrors} />
        </div>
        <div className="min-w-0">
          <span className={cellLabel}>Logo / motif</span>
          <LogoCell line={line} update={update} />
        </div>
        <div className="min-w-0">
          <span className={cellLabel}>Texts</span>
          <TextsCell line={line} update={update} />
        </div>
        <div className="min-w-0">
          <span className={cellLabel}>Extras</span>
          <ExtrasCell line={line} update={update} />
        </div>
      </div>

      <div className="flex items-end justify-between gap-4 xl:contents">
        <div className="grid justify-items-start gap-1 xl:justify-items-center">
          <label htmlFor={qid} className={cellLabel}>
            Quantity
          </label>
          <TextInput
            id={qid}
            type="number"
            inputMode="numeric"
            min={p.rules.quantity.min}
            max={p.rules.quantity.max}
            value={line.quantity || ""}
            onChange={(e) => {
              const n = Math.max(0, Math.min(p.rules.quantity.max, Math.floor(Number(e.target.value) || 0)));
              update({ quantity: n, quantityFromTexts: false });
            }}
            aria-describedby={`${qid}-hint`}
            aria-invalid={showErrors && line.quantity < 1 ? true : undefined}
            className="ds-numeric !w-20 text-center font-semibold [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
          />
          <span id={`${qid}-hint`} className="text-caption text-fg-muted">
            {line.quantityFromTexts ? "From texts" : "Set manually"}
          </span>
        </div>
        <div className="text-right xl:text-left">
          <span className={cellLabel}>Subtotal</span>
          <span className="ds-numeric block text-body font-bold text-fg">{formatMoney(lineTotal(priceOf(p), line.quantity))}</span>
        </div>
      </div>

      <div className="absolute right-3 top-4 sm:right-5 xl:static">
        <IconButton icon="trash" label={`Remove line ${index + 1}, ${p.name}`} size="sm" onClick={remove} />
      </div>
    </li>
  );
}

/**
 * Quickorder: build a whole order on one page. Search adds a product as a line; each line takes its own colours,
 * logo/motif, texts, extras and quantity. "Add all to cart" adds every line to the regular cart through the cart
 * adapter and opens the cart, where the order is completed as usual. Incomplete lines are marked and nothing is added.
 */
export function QuickOrderPage() {
  const router = useRouter();
  const toast = useToast();
  const [lines, setLines] = useState<QuickLine[]>(seedLines);
  const [showErrors, setShowErrors] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ title: string; body: string } | null>(null);
  const [announce, setAnnounce] = useState("");

  const pieces = lines.reduce((n, l) => n + l.quantity, 0);
  const subtotal = lines.reduce((n, l) => n + priceOf(productOf(l)).amount * l.quantity, 0);
  const incomplete = lines.filter((l) => missingFor(l).length > 0);

  const update = (key: string) => (patch: Partial<QuickLine>) => setLines((ls) => ls.map((l) => (l.key === key ? { ...l, ...patch } : l)));

  function add(p: StockProductDetail) {
    setLines((ls) => [...ls, newLine(p.id)]);
    setAnnounce(`${p.name} added as line ${lines.length + 1}.`);
  }

  async function addAll() {
    setError(null);
    if (incomplete.length) {
      setShowErrors(true);
      setError({ title: "Some lines are not complete", body: `${incomplete.length === 1 ? "1 line needs" : `${incomplete.length} lines need`} colours. Choose the colours marked in red, then add to cart again.` });
      return;
    }
    setBusy(true);
    for (const line of lines) {
      const r = await cartAdapter.addLine(toCartLine(line));
      if (!r.ok) {
        setBusy(false);
        setError({ title: "Not everything was added", body: `${productOf(line).name} could not be added: ${r.message} The lines before it are already in your cart.` });
        return;
      }
    }
    toast.show({ title: "Added to your cart", body: `${lines.length} ${lines.length === 1 ? "line" : "lines"}, ${pieces} pieces.` });
    router.push(`${BASE}/cart`);
  }

  return (
    <div className="grid gap-6">
      {toast.node}
      <p aria-live="polite" className="sr-only">
        {announce}
      </p>

      <section aria-labelledby="order-lines-title" className="overflow-hidden rounded-lg border border-line bg-surface shadow-sm">
        <header className="flex items-center justify-between gap-4 bg-surface-inverse px-4 py-4 text-fg-inverse sm:px-6">
          <h2 id="order-lines-title" className="flex items-center gap-2.5 text-h5 text-fg-inverse">
            <Icon name="list" size={22} />
            Order lines
          </h2>
          <span className="ds-numeric text-body-sm text-fg-inverse-muted">
            {lines.length} {lines.length === 1 ? "line" : "lines"}
          </span>
        </header>

        <div className="border-b border-line bg-surface-alt px-4 py-5 sm:px-6">
          <ProductSearch onPick={add} />
        </div>

        {lines.length ? (
          <>
            <div aria-hidden="true" className={cx("hidden gap-3 border-b border-line px-6 py-3 text-label uppercase tracking-wide text-fg-secondary xl:grid", COLS)}>
              <span>#</span>
              <span>Product</span>
              <span>Colours</span>
              <span>Logo / motif</span>
              <span>Texts</span>
              <span>Extras</span>
              <span className="text-center">Quantity</span>
              <span>Subtotal</span>
              <span />
            </div>
            <ol aria-label="Order lines">
              {lines.map((l, i) => (
                <LineRow
                  key={l.key}
                  line={l}
                  index={i}
                  showErrors={showErrors}
                  update={update(l.key)}
                  remove={() => {
                    setLines((ls) => ls.filter((x) => x.key !== l.key));
                    setAnnounce(`Line ${i + 1}, ${productOf(l).name}, removed.`);
                  }}
                />
              ))}
            </ol>
          </>
        ) : (
          <StateMessage className="m-6" icon="list" title="No order lines yet" body="Search for a product by name or article number to add your first line." />
        )}

        <div className="flex flex-wrap items-center justify-between gap-4 bg-surface-alt px-4 py-4 sm:px-6">
          <p className="ds-numeric text-body text-fg-secondary">
            Total: <span className="font-bold text-fg">{pieces} pcs</span> · <span className="font-bold text-fg">{lines.length} {lines.length === 1 ? "product" : "products"}</span> · Subtotal{" "}
            <span className="text-h5 text-fg">{formatMoney({ amount: subtotal, currency: "SEK" })}</span> <span className="text-body-sm">excl. VAT</span>
          </p>
          <Button variant="outline" iconStart="plus" onClick={focusSearch}>
            Add another product
          </Button>
        </div>
      </section>

      {error ? (
        <Alert tone="error" title={error.title}>
          {error.body}
        </Alert>
      ) : null}

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-end">
        <Dialog
          title="Clear all order lines?"
          trigger={(open) => (
            <Button variant="outline" iconStart="trash" onClick={open} disabled={!lines.length || busy}>
              Clear all
            </Button>
          )}
          footer={(close) => (
            <>
              <Button variant="outline" onClick={close}>
                Keep lines
              </Button>
              <Button
                variant="primary"
                onClick={() => {
                  setLines([]);
                  setShowErrors(false);
                  setError(null);
                  setAnnounce("All order lines cleared.");
                  close();
                }}
              >
                Clear all
              </Button>
            </>
          )}
        >
          <p className="text-body text-fg-secondary">All {lines.length} lines and their colours, logos and texts are removed. Your shopping cart is not changed.</p>
        </Dialog>
        <Button variant="accent" iconStart="bag" size="lg" loading={busy} disabled={!lines.length} onClick={addAll}>
          Add all to cart
        </Button>
      </div>
      <p className="-mt-3 text-right text-body-sm text-fg-secondary">You go to the shopping cart, where you can check the order and complete it at checkout.</p>
    </div>
  );
}
