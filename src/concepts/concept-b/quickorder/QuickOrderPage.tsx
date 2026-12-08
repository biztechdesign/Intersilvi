"use client";

import { useCallback, useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Alert, Button, Dialog, Icon, QuantityStepper, Skeleton, Spinner, StateMessage, TextInput, cx, useToast } from "@/design-system";
import { RosetteArt } from "@/components/art/RosetteArt";
import { RosetteSwatch } from "@/components/art/RosetteSwatch";
import { cartAdapter } from "@/lib/cart/adapter";
import { lineTotal } from "@/lib/cart/totals";
import type { CartLine } from "@/lib/cart/types";
import type { RosetteArtSpec } from "@/lib/commerce/types";
import { formatMoney } from "@/lib/format";
import type { StockProductDetail } from "@/lib/product/types";
import { BASE } from "../base";
import { ActionMenu } from "./ActionMenu";
import { CellError, ColoursCell, ExtrasCell, LogoCell, TextsCell } from "./LineCells";
import { CUTS, TASSELS, catalogue, duplicateLine, isOrderable, newLine, plural, priceOf, problemsOf, productOf, readOrder, searchProducts, writeOrder, type QuickLine } from "./model";

/**
 * Desktop columns (from 1280px): product, colours, logo/motif, texts, extras, quantity, subtotal, actions.
 * Product gets the most room so names stay on one line where they can; the optional columns share the rest evenly.
 * Quantity is exactly the stepper's width. Below 1280px each item is a card.
 */
const COLS = "xl:grid-cols-[minmax(12.5rem,1.3fr)_minmax(10rem,1.05fr)_minmax(10.25rem,1.1fr)_minmax(7.75rem,0.85fr)_minmax(7.75rem,0.85fr)_9.25rem_minmax(5.5rem,0.55fr)_2.75rem]";

const SEARCH_ID = "quickorder-search";
const focusSearch = () => {
  const el = document.getElementById(SEARCH_ID);
  el?.scrollIntoView({
    behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
    block: "center",
  });
  el?.focus({ preventScroll: true });
};

const artFor = (p: StockProductDetail, line?: QuickLine): RosetteArtSpec => {
  const v = p.variants.find((x) => x.id === line?.variantId) ?? p.variants[0]!;
  const c = p.centreColours.find((x) => x.id === line?.centreId);
  return {
    shape: p.art?.shape ?? "classic",
    rings: v.rings,
    tails: [v.rings[0], v.rings[1], v.rings[0]],
    centre: c?.ribbon ?? v.previewCentre,
    centreLabel: p.art?.centreLabel,
  };
};

/** Short stable hash, so items with the same configuration merge in the cart and any difference stays a separate line. */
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
      art: artFor(p, line),
      acceptsLogo: p.rules.logo.accepted,
      logoColourCompatible: true,
      minQuantity: p.rules.quantity.min,
      maxQuantity: p.rules.quantity.max,
    },
    configuration: {
      productId: p.id,
      variantId: v.id,
      variantName: v.name,
      centreColourId: c?.id,
      centreColourName: c?.name,
      sku: p.articleNumber,
    },
  };
}

/** PROTOTYPE first visit only: one finished and one unfinished item, so both states can be reviewed. */
function seedLines(): QuickLine[] {
  const a = {
    ...newLine(catalogue[0]!.id),
    variantId: "blue-yellow",
    centreId: "gold",
    texts: ["Class 1 – Novice", "Class 2 – Elementary", "Class 3 – Medium"],
    quantityFromTexts: true,
    quantity: 3,
    tassel: "gold" as const,
  };
  const b = { ...newLine(catalogue[5]!.id), quantity: 10 };
  return [a, b];
}

/** Review hook, like the product page's ?state=: "?state=submit-error" makes the second item fail once. */
let failOnce = true;

/* ---------- Search ---------- */

function ProductSearch({ onPick }: { onPick: (p: StockProductDetail) => void }) {
  const id = SEARCH_ID;
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<StockProductDetail[]>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const ticket = useRef(0);
  const q = query.trim();
  const show = open && q.length > 0;

  useEffect(() => {
    if (!q) {
      setResults([]);
      setLoading(false);
      return;
    }
    const t = ++ticket.current;
    setLoading(true);
    const timer = setTimeout(() => {
      searchProducts(q).then((r) => {
        if (t !== ticket.current) return;
        setResults(r);
        setLoading(false);
        setActive(Math.max(0, r.findIndex(isOrderable)));
      });
    }, 120);
    return () => clearTimeout(timer);
  }, [q]);

  function pick(p: StockProductDetail) {
    if (!isOrderable(p)) return;
    onPick(p);
    setQuery("");
    setOpen(false);
    document.getElementById(id)?.focus();
  }

  function move(step: number) {
    if (!results.length) return;
    let i = active;
    for (let n = 0; n < results.length; n++) {
      i = (i + step + results.length) % results.length;
      if (isOrderable(results[i]!)) break;
    }
    setActive(i);
  }

  function onKey(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      setOpen(true);
      move(e.key === "ArrowDown" ? 1 : -1);
    } else if (e.key === "Enter") {
      e.preventDefault();
      const r = results[active];
      if (r && !loading) pick(r);
    } else if (e.key === "Escape") setOpen(false);
  }

  return (
    <div className="grid gap-2">
      <label htmlFor={id} className="sr-only">
        Add a product
      </label>
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative min-w-0 flex-1 lg:max-w-2xl">
          <Icon name="search" size={20} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-fg-secondary" />
          <TextInput
            id={id}
            role="combobox"
            aria-expanded={show}
            aria-controls={`${id}-list`}
            aria-autocomplete="list"
            aria-describedby={`${id}-hint`}
            aria-activedescendant={show && !loading && results[active] ? `${id}-opt-${active}` : undefined}
            autoComplete="off"
            placeholder="Search by product name or article no."
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setOpen(true);
            }}
            onKeyDown={onKey}
            onFocus={() => setOpen(true)}
            onBlur={() => setOpen(false)}
            className="!pl-12 !pr-12"
          />
          {loading && q ? <Spinner size="sm" label="Searching" className="absolute right-4 top-1/2 -translate-y-1/2" /> : null}
          {show ? (
            <ul
              id={`${id}-list`}
              role="listbox"
              aria-label="Matching products"
              aria-busy={loading || undefined}
              className="absolute inset-x-0 top-full z-overlay mt-1 max-h-96 overflow-y-auto rounded-md border border-line bg-surface p-1.5 shadow-md"
            >
              {loading && !results.length ? (
                <li role="option" aria-selected={false} aria-disabled="true" className="px-3 py-3 text-body-sm text-fg-secondary">
                  Searching…
                </li>
              ) : results.length ? (
                results.map((p, i) => {
                  const ok = isOrderable(p);
                  return (
                    <li
                      key={p.id}
                      id={`${id}-opt-${i}`}
                      role="option"
                      aria-selected={i === active}
                      aria-disabled={!ok || undefined}
                      onMouseDown={(e) => e.preventDefault()}
                      onMouseEnter={() => ok && setActive(i)}
                      onClick={() => pick(p)}
                      className={cx("flex items-center gap-3 rounded-sm px-3 py-2", ok ? "cursor-pointer" : "cursor-not-allowed opacity-60", ok && i === active && "bg-surface-alt")}
                    >
                      <RosetteSwatch spec={artFor(p)} className="h-10 w-10" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-body-sm font-semibold text-fg">{p.name}</span>
                        <span className="ds-numeric block text-caption text-fg-secondary">{ok ? `Art. no. ${p.articleNumber}` : "This product is currently unavailable."}</span>
                      </span>
                      {ok ? <span className="ds-numeric flex-none text-body-sm font-semibold text-fg">{formatMoney(priceOf(p))}</span> : null}
                    </li>
                  );
                })
              ) : (
                <li role="option" aria-selected={false} aria-disabled="true" className="px-3 py-3 text-body-sm text-fg-secondary">
                  No products found. Try another name or article number.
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
            if (r && q && !loading && isOrderable(r)) pick(r);
            else {
              setOpen(true);
              document.getElementById(id)?.focus();
            }
          }}
        >
          Add product
        </Button>
      </div>
      <p id={`${id}-hint`} className="text-caption text-fg-secondary">
        For example: Dressage, PROTO-05
      </p>
    </div>
  );
}

/* ---------- One order item ---------- */

/** Label + control. Phones: label beside the control. Tablets: label above. Desktop table: the column header labels it. */
function Cell({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <div className={cx("grid min-w-0 grid-cols-[5.5rem_minmax(0,1fr)] items-start gap-3 sm:block", className)}>
      <span className="pt-3 text-label text-fg-secondary sm:mb-1.5 sm:block sm:pt-0 xl:sr-only">{label}</span>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

function QuantityCell({ line, update, showErrors }: { line: QuickLine; update: (patch: Partial<QuickLine>) => void; showErrors: boolean }) {
  const id = useId();
  const p = productOf(line);
  const { min, max } = p.rules.quantity;
  const bad = line.quantity < min || line.quantity > max;
  /* Calculated: the same footprint as the stepper (44 + 56 + 44px), so the numbers line up down the column, but flat,
     with a lock where the minus button would be. */
  if (line.quantityFromTexts)
    return (
      <div className="grid justify-items-start gap-1.5">
        <span className="text-label text-fg-secondary xl:sr-only">Quantity</span>
        <output aria-label={`Quantity ${line.quantity}, calculated from texts`} className="ds-numeric inline-flex h-11 items-stretch overflow-hidden rounded-input border border-line bg-surface-alt text-body font-semibold text-fg">
          <span className="grid w-11 place-items-center text-fg-secondary" aria-hidden="true">
            <Icon name="lock" size={16} />
          </span>
          <span className="grid w-14 place-items-center">{line.quantity}</span>
          <span className="w-11" aria-hidden="true" />
        </output>
        <p className="text-caption leading-snug text-fg-secondary">
          Calculated from texts
          <br />
          <button type="button" onClick={() => update({ quantityFromTexts: false })} className="font-semibold text-fg-link underline underline-offset-2 hover:no-underline">
            Set manually
          </button>
        </p>
      </div>
    );
  return (
    <div className="grid justify-items-start gap-1 [&_label]:text-fg-secondary xl:[&_label]:sr-only">
      <QuantityStepper id={id} label="Quantity" value={line.quantity} min={min} max={max} onChange={(n) => update({ quantity: n })} />
      {showErrors && bad ? <CellError id={`${id}-err`}>{`Enter ${min}–${max}`}</CellError> : null}
    </div>
  );
}

function LineRow({ line, showErrors, update, duplicate, remove }: { line: QuickLine; showErrors: boolean; update: (patch: Partial<QuickLine>) => void; duplicate: () => void; remove: () => void }) {
  const p = productOf(line);
  const problems = problemsOf(line);
  const flagged = showErrors && problems.length > 0;
  const unavailable = problems.includes("unavailable");
  const menu = (
    <ActionMenu
      label={`Actions for ${p.name}`}
      actions={[
        { label: "Duplicate item", icon: "copy", onSelect: duplicate },
        {
          label: "Remove item",
          icon: "trash",
          onSelect: remove,
          destructive: true,
        },
      ]}
    />
  );
  return (
    <li
      id={`item-${line.key}`}
      aria-label={p.name}
      className={cx(
        "grid scroll-mt-48 gap-4 border-b border-line px-4 py-5 transition-colors duration-fast last:border-b-0 sm:px-6 xl:items-start xl:gap-x-3 xl:gap-y-0 xl:px-5 xl:py-4 xl:hover:bg-surface-alt xl:focus-within:bg-surface-alt",
        COLS,
        flagged && "shadow-[inset_3px_0_0_rgb(var(--ds-color-status-error))]",
      )}
    >
      {/* Product: name first, article number and unit price quieter. The picture follows the chosen colours. */}
      {/* The 56px picture is centred on the 44px control line (-6px), so it lines up with the controls beside it. */}
      <div className="flex min-w-0 items-start gap-3">
        <a href={`${BASE}${p.href}`} tabIndex={-1} aria-hidden="true" className="grid h-14 w-14 flex-none place-items-center overflow-hidden rounded-md bg-surface-sunken p-1 xl:-mt-1.5">
          <RosetteArt spec={artFor(p, line)} className="h-full w-auto" />
        </a>
        <div className="min-w-0 flex-1">
          <a href={`${BASE}${p.href}`} className="text-body font-semibold leading-snug text-fg no-underline hover:underline">
            {p.name}
          </a>
          <p className="ds-numeric mt-0.5 text-caption text-fg-secondary">Art. no. {p.articleNumber}</p>
          <p className="ds-numeric text-body-sm text-fg">{formatMoney(priceOf(p))} / piece</p>
          {unavailable ? <CellError id={`unavail-${line.key}`}>This product is currently unavailable.</CellError> : null}
        </div>
        <div className="-mr-2 -mt-1 xl:hidden">{menu}</div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4 xl:contents">
        <Cell label="Colours">
          <ColoursCell line={line} update={update} showErrors={showErrors} />
        </Cell>
        <Cell label="Logo / motif">
          <LogoCell line={line} update={update} />
        </Cell>
        <Cell label="Texts">
          <TextsCell line={line} update={update} />
        </Cell>
        <Cell label="Extras">
          <ExtrasCell line={line} update={update} />
        </Cell>
      </div>

      <div className="flex items-start justify-between gap-4 border-t border-line pt-4 xl:contents">
        <QuantityCell line={line} update={update} showErrors={showErrors} />
        <div className="text-right xl:flex xl:h-11 xl:items-center xl:justify-end">
          <span className="block text-label text-fg-secondary xl:sr-only">Subtotal</span>
          <span className="ds-numeric mt-1 block text-body font-bold text-fg xl:mt-0">{formatMoney(lineTotal(priceOf(p), line.quantity))}</span>
        </div>
      </div>

      <div className="hidden justify-end xl:flex">{menu}</div>
    </li>
  );
}

/* ---------- Order summary ---------- */

/**
 * Order summary with the one primary action. It sticks to the bottom of the screen while the customer works on a long
 * order and settles under the list at the end, so it never covers the footer. While it is stuck, the help launcher
 * moves up (--ds-bottom-bar) so the two never overlap. Dialogs open in the top layer, above it.
 */
function OrderSummary({ items, pieces, subtotal, busy, onSubmit }: { items: number; pieces: number; subtotal: number; busy: boolean; onSubmit: () => void }) {
  const bar = useRef<HTMLDivElement>(null);
  const sentinel = useRef<HTMLDivElement>(null);
  const [stuck, setStuck] = useState(false);

  useEffect(() => {
    const s = sentinel.current;
    if (!s) return;
    const io = new IntersectionObserver(([e]) => setStuck(!!e && !e.isIntersecting && e.boundingClientRect.top > 0), { threshold: 0 });
    io.observe(s);
    return () => io.disconnect();
  }, []);

  /* Keep the help launcher just above the bar whenever the bar is where the launcher would sit (the bottom 72px of the
     screen), stuck or settling into place, so it never covers "Add all to cart". */
  useEffect(() => {
    const root = document.documentElement.style;
    let frame = 0;
    const place = () => {
      frame = 0;
      const r = bar.current?.getBoundingClientRect();
      const h = window.innerHeight;
      const lift = r && r.top < h && r.bottom > h - 72 ? Math.round(h - r.top + 12) : 0;
      root.setProperty("--ds-bottom-bar", `${lift}px`);
    };
    const queue = () => (frame ||= requestAnimationFrame(place));
    place();
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue);
    /* The bar also moves without a scroll when the page above it changes height (an alert, an added or removed item). */
    const ro = new ResizeObserver(queue);
    ro.observe(document.body);
    if (bar.current) ro.observe(bar.current);
    return () => {
      ro.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", queue);
      window.removeEventListener("resize", queue);
      root.setProperty("--ds-bottom-bar", "0px");
    };
  }, []);

  return (
    <>
      <div ref={bar} className="sticky bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-sticky">
        <section
          aria-labelledby="order-summary-title"
          className={cx(
            "flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-lg border border-line bg-surface px-4 py-3 transition-shadow duration-base sm:flex-nowrap sm:gap-x-8 sm:px-6 sm:py-4",
            stuck ? "shadow-lg" : "shadow-xs",
          )}
        >
          <h2 id="order-summary-title" className="sr-only">
            Order summary
          </h2>
          {/* Left: what is in the order, then the amount. Right: the one action and what happens next. */}
          <div className="min-w-0">
            <p className="ds-numeric text-caption text-fg-secondary sm:text-body-sm">
              {plural(items, "item")} · {plural(pieces, "piece")}
            </p>
            <p className="mt-0.5 flex flex-wrap items-baseline gap-x-2">
              <span className="text-body-sm text-fg-secondary max-sm:sr-only">Subtotal excl. VAT</span>
              <span className="ds-numeric text-h5 text-fg sm:text-h3" aria-live="polite">
                {formatMoney({ amount: subtotal, currency: "SEK" })}
              </span>
              <span className="text-caption text-fg-secondary sm:hidden" aria-hidden="true">
                excl. VAT
              </span>
            </p>
          </div>
          <div className="flex flex-none flex-col items-end gap-1.5 max-sm:contents">
            <Button variant="accent" size="lg" iconStart="bag" loading={busy} onClick={onSubmit} className="flex-none sm:min-w-[15rem]">
              Add all to cart
            </Button>
            <p className={cx("text-caption text-fg-secondary max-sm:basis-full", stuck && "max-sm:hidden")}>Review your order before checkout.</p>
          </div>
        </section>
      </div>
      <div ref={sentinel} aria-hidden="true" className="h-px" />
    </>
  );
}

/* ---------- Page ---------- */

/**
 * Quick order: build a whole order on one page. Search adds a product as an item; each item takes its own colours,
 * logo/motif, texts, extras and quantity. "Add all to cart" validates every item, adds them to the regular cart through
 * the cart adapter and opens the cart. The unfinished order is kept in this browser tab between visits.
 */
export function QuickOrderPage() {
  const router = useRouter();
  const toast = useToast();
  const [lines, setLines] = useState<QuickLine[] | null>(null);
  const [showErrors, setShowErrors] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ title: string; body: string } | null>(null);
  const [announce, setAnnounce] = useState("");
  const submitting = useRef(false);

  /* Restore the unfinished order after mount (storage is browser-only), then keep it saved on every change. */
  useEffect(() => setLines(readOrder() ?? seedLines()), []);
  useEffect(() => {
    if (lines) writeOrder(lines);
  }, [lines]);

  const focusLater = (id: string) => setTimeout(() => document.getElementById(id)?.focus(), 0);
  const update = useCallback((key: string) => (patch: Partial<QuickLine>) => setLines((ls) => ls!.map((l) => (l.key === key ? { ...l, ...patch } : l))), []);

  if (!lines)
    return (
      <div role="status" aria-label="Loading your order" className="grid gap-4">
        <Skeleton className="h-36 rounded-lg" />
        <Skeleton className="h-28 rounded-lg" />
        <Skeleton className="h-28 rounded-lg" />
      </div>
    );

  const pieces = lines.reduce((n, l) => n + l.quantity, 0);
  const subtotal = lines.reduce((n, l) => n + priceOf(productOf(l)).amount * l.quantity, 0);

  function add(p: StockProductDetail) {
    setLines((ls) => [...ls!, newLine(p.id)]);
    setAnnounce(`${p.name} added. ${plural(lines!.length + 1, "item")} in your order.`);
  }

  function duplicate(index: number) {
    const copy = duplicateLine(lines![index]!);
    setLines((ls) => [...ls!.slice(0, index + 1), copy, ...ls!.slice(index + 1)]);
    setAnnounce(`${productOf(copy).name} duplicated below the original.`);
    focusLater(`item-${copy.key}`);
  }

  function remove(index: number) {
    const gone = lines![index]!;
    const name = productOf(gone).name;
    setLines((ls) => ls!.filter((l) => l.key !== gone.key));
    toast.show({
      title: `${name} removed`,
      icon: "trash",
      action: {
        label: "Undo",
        onClick: () => {
          setLines((ls) => [...ls!.slice(0, index), gone, ...ls!.slice(index)]);
          setAnnounce(`${name} restored.`);
          focusLater(`item-${gone.key}`);
        },
      },
    });
    const next = lines![index + 1] ?? lines![index - 1];
    if (next) focusLater(`item-${next.key}`);
    else focusLater(SEARCH_ID);
  }

  async function addAll() {
    if (submitting.current || !lines!.length) return;
    setNotice(null);
    const invalid = lines!.filter((l) => problemsOf(l).length > 0);
    if (invalid.length) {
      setShowErrors(true);
      setNotice({
        title: "Some items need attention",
        body: `${plural(invalid.length, "item")} ${invalid.length === 1 ? "is" : "are"} missing a required choice. ${invalid.length === 1 ? "It is" : "They are"} marked in the list.`,
      });
      const first = invalid[0]!;
      const row = document.getElementById(`item-${first.key}`);
      row?.scrollIntoView({
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
        block: "center",
      });
      const firstProblem = problemsOf(first)[0];
      const target = firstProblem === "colours" || firstProblem === "centre" ? document.getElementById(`colours-${first.key}`) : row?.querySelector<HTMLElement>("input, button");
      target?.focus({ preventScroll: true });
      return;
    }
    submitting.current = true;
    setBusy(true);
    const fail = failOnce && window.location.search.includes("state=submit-error");
    const added: string[] = [];
    for (const [i, line] of lines!.entries()) {
      const r = fail && i === 1 ? ({ ok: false, message: "Prototype failure" } as const) : await cartAdapter.addLine(toCartLine(line));
      if (!r.ok) {
        if (fail) failOnce = false;
        /* Items already in the cart leave this list, so trying again never adds them twice. */
        setLines((ls) => ls!.filter((l) => !added.includes(l.key)));
        setNotice({
          title: "We couldn't add your order to the cart. Please try again.",
          body: added.length ? `${plural(added.length, "item")} ${added.length === 1 ? "was" : "were"} added to your cart and removed from this list. The other items are kept here.` : "Your order and all its choices are kept here.",
        });
        submitting.current = false;
        setBusy(false);
        return;
      }
      added.push(line.key);
    }
    /* Everything is in the cart: start the next Quick order empty, then open the cart as the product pages do. */
    setLines([]);
    writeOrder([]);
    router.push(`${BASE}/cart`);
  }

  return (
    <div className="grid gap-5">
      {toast.node}
      <p aria-live="polite" className="sr-only">
        {announce}
      </p>

      <section aria-labelledby="order-items-title" className="rounded-lg border border-line bg-surface">
        <div className="grid gap-3 border-b border-line px-4 pb-4 pt-5 sm:px-6 xl:px-5">
          <header className="flex items-baseline justify-between gap-4">
            <h2 id="order-items-title" className="text-h4">
              Order items
            </h2>
            <span className="ds-numeric text-body-sm text-fg-secondary">{plural(lines.length, "item")}</span>
          </header>
          <ProductSearch onPick={add} />
        </div>

        {lines.length ? (
          <>
            <div aria-hidden="true" className={cx("hidden gap-x-3 border-b border-line px-5 py-3 text-label text-fg-secondary xl:grid", COLS)}>
              <span>Product</span>
              <span>Colours</span>
              <span>Logo / motif</span>
              <span>Texts</span>
              <span>Extras</span>
              <span>Quantity</span>
              <span className="text-right">Subtotal</span>
              <span className="sr-only">Actions</span>
            </div>
            <ul aria-label="Order items">
              {lines.map((l, i) => (
                <LineRow key={l.key} line={l} showErrors={showErrors} update={update(l.key)} duplicate={() => duplicate(i)} remove={() => remove(i)} />
              ))}
            </ul>
            <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t border-line px-4 py-3 sm:px-6 xl:px-5">
              <Button variant="text" iconStart="plus" onClick={focusSearch}>
                Add another product
              </Button>
              <Dialog
                title="Clear all items?"
                trigger={(open) => (
                  <Button variant="text" iconStart="trash" onClick={open} disabled={busy} className="!font-normal !text-status-error">
                    Clear all
                  </Button>
                )}
                footer={(close) => (
                  <>
                    <Button variant="outline" onClick={close}>
                      Cancel
                    </Button>
                    <Button
                      variant="destructive"
                      onClick={() => {
                        setLines([]);
                        setShowErrors(false);
                        setNotice(null);
                        setAnnounce("All items cleared.");
                        close();
                        focusLater(SEARCH_ID);
                      }}
                    >
                      Clear all
                    </Button>
                  </>
                )}
              >
                <p className="text-body text-fg-secondary">This will remove all products and their configurations from your current Quick order. Your shopping cart is not changed.</p>
              </Dialog>
            </div>
          </>
        ) : (
          <StateMessage className="m-4 sm:m-6" icon="bag" title="Your order is empty" body="Search for a product to get started." />
        )}
      </section>

      {notice ? (
        <Alert tone="error" title={notice.title}>
          {notice.body}
        </Alert>
      ) : null}

      {lines.length ? <OrderSummary items={lines.length} pieces={pieces} subtotal={subtotal} busy={busy} onSubmit={addAll} /> : null}
    </div>
  );
}
