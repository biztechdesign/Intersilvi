"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useState, type ReactNode } from "react";
import { Alert, Badge, Button, ButtonLink, Dialog, Dropdown, Icon, IconButton, SearchInput, Select, Skeleton, useToast, cx, type BadgeVariant } from "@/design-system";
import { RosetteArt } from "@/components/art/RosetteArt";
import { accountAdapter, type DesignRow, type Loaded, type OrderLineRow, type OrderRow, type ReviewRow, type WishlistRow } from "@/lib/account/adapter";
import type { OrderStatus } from "@/lib/account/sample";
import { cartAdapter } from "@/lib/cart/adapter";
import { lineTotal } from "@/lib/cart/totals";
import type { CartLine } from "@/lib/cart/types";
import { formatMoney } from "@/lib/format";
import { horseProductDetails } from "@/lib/product/mock";
import { BASE } from "../base";
import { AccountEmpty, AccountHeading, PrototypeNote } from "./parts";

/** Loads a list through the adapter. A failed request is an error with a retry, never an empty state. */
function useList<T>(load: () => Promise<Loaded<T>>) {
  const [state, setState] = useState<{ status: "loading" | "ready" | "error"; rows: T[] }>({ status: "loading", rows: [] });
  const run = () => {
    setState({ status: "loading", rows: [] });
    load().then((r) => setState(r.ok ? { status: "ready", rows: r.value } : { status: "error", rows: [] }));
  };
  useEffect(run, []); // eslint-disable-line react-hooks/exhaustive-deps
  return { ...state, retry: run };
}

function Loading({ rows = 3 }: { rows?: number }) {
  return (
    <div role="status" aria-live="polite" className="grid gap-3">
      <span className="sr-only">Loading</span>
      {Array.from({ length: rows }, (_, i) => (
        <Skeleton key={i} className="h-14 w-full rounded-md" />
      ))}
    </div>
  );
}

function LoadError({ what, retry }: { what: string; retry: () => void }) {
  return (
    <Alert tone="error" title={`We couldn't load ${what}`} action={<Button variant="outline" size="sm" onClick={retry}>Try again</Button>}>
      Check your connection and try again. Your information is safe.
    </Alert>
  );
}

export const formatDate = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

/* ---------- Paging ---------- */

/** Page controls for a list: rows per page (optional), the range shown, and first / previous / next / last. */
function Pager({ total, page, size, onPage, onSize, sizes }: { total: number; page: number; size: number; onPage: (p: number) => void; onSize?: (n: number) => void; sizes?: number[] }) {
  const id = useId();
  const pages = Math.max(1, Math.ceil(total / size));
  const from = total === 0 ? 0 : (page - 1) * size + 1;
  const to = Math.min(total, page * size);
  return (
    <div className="mt-4 flex flex-wrap items-center justify-end gap-x-6 gap-y-2 border-t border-line pt-3 text-body-sm">
      {onSize && sizes ? (
        <div className="flex items-center gap-2">
          <label htmlFor={id} className="text-fg-secondary">
            Results per page
          </label>
          <Select id={id} value={size} onChange={(e) => onSize(Number(e.target.value))} className="!min-h-10 !w-20">
            {sizes.map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </Select>
        </div>
      ) : null}
      <p className="ds-numeric text-fg-secondary" aria-live="polite">
        {from}–{to} of {total}
      </p>
      <div className="flex items-center">
        <IconButton icon="first-page" label="First page" disabled={page <= 1} onClick={() => onPage(1)} />
        <IconButton icon="chevron-left" label="Previous page" disabled={page <= 1} onClick={() => onPage(page - 1)} />
        <IconButton icon="chevron-right" label="Next page" disabled={page >= pages} onClick={() => onPage(page + 1)} />
        <IconButton icon="last-page" label="Last page" disabled={page >= pages} onClick={() => onPage(pages)} />
      </div>
    </div>
  );
}

/* ---------- Orders ---------- */

const STATUS: Record<OrderStatus, { label: string; variant: BadgeVariant }> = {
  pending: { label: "Pending", variant: "warning" },
  processing: { label: "Processing", variant: "info" },
  shipped: { label: "Shipped", variant: "success" },
  cancelled: { label: "Cancelled", variant: "error" },
};

export const OrderStatusBadge = ({ status }: { status: OrderStatus }) => <Badge variant={STATUS[status].variant}>{STATUS[status].label}</Badge>;

const COUNTRY: Record<string, string> = { SE: "Sweden", NO: "Norway", FI: "Finland", DK: "Denmark" };

const PERIODS = [
  { value: "all", label: "All" },
  { value: "7d", label: "Last 7 days" },
  { value: "30d", label: "Last 30 days" },
  { value: "last-month", label: "Last month" },
  { value: "3m", label: "Last 3 months" },
  { value: "6m", label: "Last 6 months" },
  { value: "1y", label: "Last 1 year" },
];

/** Whether an order date falls in the chosen period. "Last month" is the previous calendar month. */
function inPeriod(iso: string, period: string) {
  if (period === "all") return true;
  const d = new Date(`${iso}T12:00:00`);
  const now = new Date();
  if (period === "last-month") {
    const start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const end = new Date(now.getFullYear(), now.getMonth(), 1);
    return d >= start && d < end;
  }
  const from = new Date(now);
  if (period === "7d") from.setDate(now.getDate() - 7);
  else if (period === "30d") from.setDate(now.getDate() - 30);
  else from.setMonth(now.getMonth() - (period === "3m" ? 3 : period === "6m" ? 6 : 12));
  return d >= from;
}

function toCartLine(l: OrderLineRow): CartLine {
  const p = horseProductDetails.find((x) => x.id === l.productId)!;
  const v = p.variants.find((x) => x.id === l.variantId)!;
  return {
    id: `re-${p.id}-${v.id}`,
    quantity: Math.min(p.rules.quantity.max, Math.max(p.rules.quantity.min, l.quantity)),
    unitPrice: l.unitPrice,
    product: { articleNumber: p.articleNumber, name: p.name, kind: "rosette", href: p.href, specs: [`Ø ${p.diameterCm} cm`, `Length ${p.lengthCm} cm`], variant: v.name, art: l.art, acceptsLogo: p.rules.logo.accepted, logoColourCompatible: true, minQuantity: p.rules.quantity.min, maxQuantity: p.rules.quantity.max },
    configuration: { productId: p.id, variantId: v.id, variantName: v.name, sku: p.articleNumber },
  };
}

/** Order details in a dialog: what was ordered, where it went, and the total. */
function OrderDetails({ order, trigger }: { order: OrderRow; trigger: (open: () => void) => ReactNode }) {
  const s = STATUS[order.status];
  return (
    <Dialog title={`Order ${order.number}`} description={`Placed ${formatDate(order.date)}`} trigger={trigger} footer={(close) => <Button variant="primary" onClick={close}>Close</Button>}>
      <div className="grid gap-5">
        <dl className="grid grid-cols-2 gap-4 text-body-sm sm:grid-cols-3">
          <div>
            <dt className="text-label text-fg-secondary">Status</dt>
            <dd className="mt-1">
              <Badge variant={s.variant}>{s.label}</Badge>
            </dd>
          </div>
          <div>
            <dt className="text-label text-fg-secondary">Ship to</dt>
            <dd className="mt-1">{COUNTRY[order.shipTo] ?? order.shipTo}</dd>
          </div>
          <div>
            <dt className="text-label text-fg-secondary">Order total</dt>
            <dd className="ds-numeric mt-1 font-semibold">{formatMoney(order.total)}</dd>
          </div>
        </dl>
        <ul className="grid divide-y divide-line rounded-md border border-line" aria-label="Ordered products">
          {order.lines.map((l, i) => (
            <li key={i} className="flex items-center gap-3 p-3">
              <span className="grid h-14 w-14 flex-none place-items-center rounded-md bg-surface-sunken p-1">{l.art ? <RosetteArt spec={l.art} className="h-full w-auto" /> : null}</span>
              <div className="min-w-0 flex-1">
                <Link href={`${BASE}${l.href}`} className="text-body-sm font-semibold text-fg no-underline hover:underline">
                  {l.name}
                </Link>
                <p className="text-caption text-fg-secondary">{l.variant}</p>
                <p className="ds-numeric text-caption text-fg-secondary">
                  {l.quantity} × {formatMoney(l.unitPrice)}
                </p>
              </div>
              <span className="ds-numeric text-body-sm font-semibold">{formatMoney(lineTotal(l.unitPrice, l.quantity))}</span>
            </li>
          ))}
        </ul>
        <p className="text-caption text-fg-secondary">Prices per piece excl. VAT. The order total includes VAT and delivery.</p>
      </div>
    </Dialog>
  );
}

/**
 * Orders as a table: search by order number, a period filter, and paging with rows per page.
 * My orders can place an order again (its products go to the cart); Order history is view only.
 */
function OrdersTable({ title, description, load, reorder, noun }: { title: string; description?: string; load: () => Promise<Loaded<OrderRow>>; reorder?: boolean; noun: string }) {
  const { status, rows, retry } = useList<OrderRow>(load);
  const router = useRouter();
  const toast = useToast();
  const [query, setQuery] = useState("");
  const [period, setPeriod] = useState("all");
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(10);
  const [busy, setBusy] = useState<string | null>(null);

  const q = query.trim().toLowerCase();
  const filtered = useMemo(() => rows.filter((o) => inPeriod(o.date, period) && (!q || o.number.includes(q) || o.lines.some((l) => l.name.toLowerCase().includes(q)))), [rows, period, q]);
  const shown = filtered.slice((page - 1) * size, page * size);
  useEffect(() => setPage(1), [q, period, size]);

  async function again(o: OrderRow) {
    setBusy(o.id);
    for (const l of o.lines) await cartAdapter.addLine(toCartLine(l));
    setBusy(null);
    toast.show({ title: `Order ${o.number} added to your cart`, body: `${o.lines.length} ${o.lines.length === 1 ? "product" : "products"}. Check colours, logo and quantity before checkout.`, icon: "bag", action: { label: "View cart", onClick: () => router.push(`${BASE}/cart`) } });
  }

  const actions = (o: OrderRow) => (
    <div className="flex items-center justify-end">
      <OrderDetails order={o} trigger={(open) => <IconButton icon="eye" label={`View order ${o.number}`} onClick={open} />} />
      {reorder ? <IconButton icon="rotate" label={`Order ${o.number} again`} disabled={busy === o.id} onClick={() => again(o)} /> : null}
    </div>
  );

  return (
    <>
      {toast.node}
      <AccountHeading title={title} description={description} />
      {status === "loading" ? (
        <Loading rows={5} />
      ) : status === "error" ? (
        <LoadError what={noun} retry={retry} />
      ) : rows.length === 0 ? (
        <AccountEmpty icon="receipt" title="You haven't placed any orders yet" body="Your orders will appear here once you have placed one." action={<ButtonLink href={`${BASE}/horse-rosettes`} variant="primary">Explore products</ButtonLink>} />
      ) : (
        <>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <form role="search" onSubmit={(e) => e.preventDefault()} className="min-w-0 flex-1 sm:max-w-sm">
              <SearchInput id={`${noun}-search`} label={`Search ${noun}`} placeholder="Search" value={query} onChange={(e) => setQuery(e.target.value)} />
            </form>
            <Dropdown key={period} label="Filter" icon="filter" options={PERIODS} value={period} onChange={setPeriod} />
          </div>

          {shown.length === 0 ? (
            <AccountEmpty icon="receipt" title="No orders match" body="Try another order number or a longer period." action={<Button variant="outline" onClick={() => (setQuery(""), setPeriod("all"))}>Show all orders</Button>} />
          ) : (
            <>
              {/* Tablet and desktop: a table. */}
              <div className="hidden overflow-hidden rounded-lg border border-line md:block">
                <table className="w-full text-left text-body-sm">
                  <caption className="sr-only">{title}</caption>
                  <thead className="bg-surface-alt text-label text-fg-secondary">
                    <tr>
                      <th scope="col" className="px-4 py-3 font-semibold">Order</th>
                      <th scope="col" className="px-4 py-3 font-semibold">Date</th>
                      <th scope="col" className="px-4 py-3 font-semibold">Ship to</th>
                      <th scope="col" className="px-4 py-3 text-right font-semibold">Order total</th>
                      <th scope="col" className="px-4 py-3 font-semibold">Status</th>
                      <th scope="col" className="px-4 py-3 text-right font-semibold"><span className="sr-only">Actions</span></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {shown.map((o) => (
                      <tr key={o.id} className="transition-colors duration-fast hover:bg-surface-alt">
                        <th scope="row" className="ds-numeric px-4 py-1.5 font-semibold">{o.number}</th>
                        <td className="ds-numeric px-4 py-1.5">{formatDate(o.date)}</td>
                        <td className="px-4 py-1.5">{COUNTRY[o.shipTo] ?? o.shipTo}</td>
                        <td className="ds-numeric px-4 py-1.5 text-right">{formatMoney(o.total)}</td>
                        <td className="px-4 py-1.5">
                          <Badge variant={STATUS[o.status].variant}>{STATUS[o.status].label}</Badge>
                        </td>
                        <td className="px-2 py-1.5">{actions(o)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Phones: one card per order. */}
              <ul className="grid gap-3 md:hidden">
                {shown.map((o) => (
                  <li key={o.id} className="rounded-lg border border-line bg-surface p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="ds-numeric font-semibold">Order {o.number}</p>
                        <p className="ds-numeric text-body-sm text-fg-secondary">
                          {formatDate(o.date)} · {COUNTRY[o.shipTo] ?? o.shipTo}
                        </p>
                      </div>
                      <Badge variant={STATUS[o.status].variant}>{STATUS[o.status].label}</Badge>
                    </div>
                    <div className="mt-2 flex items-center justify-between gap-3">
                      <p className="ds-numeric font-semibold">{formatMoney(o.total)}</p>
                      <div className="-mr-2">{actions(o)}</div>
                    </div>
                  </li>
                ))}
              </ul>
            </>
          )}
          <Pager total={filtered.length} page={page} size={size} onPage={setPage} onSize={setSize} sizes={[10, 20, 50]} />
        </>
      )}
      <PrototypeNote />
    </>
  );
}

export function OrdersView() {
  return <OrdersTable title="My orders" load={accountAdapter.listOrders} reorder noun="orders" />;
}

export function OrderHistoryView() {
  return <OrdersTable title="Order history" load={accountAdapter.listOrderHistory} noun="order history" />;
}

/* ---------- Designs ---------- */

function DesignGrid({ rows, named }: { rows: DesignRow[]; named: boolean }) {
  return (
    <ul className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
      {rows.map((d) => (
        <li key={d.id} className="grid content-start gap-3 rounded-lg border border-line bg-surface p-3">
          <div className="grid aspect-[4/5] place-items-center rounded-md bg-surface-sunken p-3">
            <RosetteArt spec={d.art} className="h-full w-auto" />
          </div>
          <div className="min-w-0 px-1">
            <p className="text-body-sm font-semibold [overflow-wrap:anywhere]">{named ? d.name : d.product}</p>
            <p className="text-caption text-fg-secondary">
              {named ? `${d.product} · ` : ""}Updated {formatDate(d.updated)}
            </p>
          </div>
        </li>
      ))}
    </ul>
  );
}

/** My designs: rosettes the customer has finished in the designer. */
export function DesignsView() {
  const { status, rows, retry } = useList<DesignRow>(accountAdapter.listDesigns);
  const [page, setPage] = useState(1);
  const size = 12;
  return (
    <>
      <AccountHeading title="My designs" action={<ButtonLink href={`${BASE}/design-your-own`} variant="outline">Design your own rosette</ButtonLink>} />
      {status === "loading" ? (
        <Loading />
      ) : status === "error" ? (
        <LoadError what="your designs" retry={retry} />
      ) : rows.length === 0 ? (
        <AccountEmpty icon="draw" title="No designs yet" body="Designs you finish in the rosette designer will appear here." action={<ButtonLink href={`${BASE}/design-your-own`} variant="primary">Design your own rosette</ButtonLink>} />
      ) : (
        <>
          <DesignGrid rows={rows.slice((page - 1) * size, page * size)} named={false} />
          <Pager total={rows.length} page={page} size={size} onPage={setPage} />
        </>
      )}
      <PrototypeNote />
    </>
  );
}

/** My saved designs: unfinished designs saved in the designer, with a name to find them by. */
export function SavedDesignsView() {
  const { status, rows, retry } = useList<DesignRow>(accountAdapter.listSavedDesigns);
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const shown = rows.filter((d) => !q || d.name.toLowerCase().includes(q));
  return (
    <>
      <AccountHeading title="My saved designs" />
      {status === "loading" ? (
        <Loading />
      ) : status === "error" ? (
        <LoadError what="your saved designs" retry={retry} />
      ) : rows.length === 0 ? (
        <AccountEmpty icon="bookmark" title="No saved designs" body="Save a design in the rosette designer and it will appear here." action={<ButtonLink href={`${BASE}/design-your-own`} variant="primary">Design your own rosette</ButtonLink>} />
      ) : (
        <>
          <form role="search" onSubmit={(e) => e.preventDefault()} className="mb-4 sm:max-w-sm">
            <SearchInput id="saved-search" label="Search saved designs" placeholder="Search" value={query} onChange={(e) => setQuery(e.target.value)} />
          </form>
          {shown.length === 0 ? (
            <AccountEmpty icon="bookmark" title="No saved designs match" body="Try another name." action={<Button variant="outline" onClick={() => setQuery("")}>Show all saved designs</Button>} />
          ) : (
            <DesignGrid rows={shown} named />
          )}
        </>
      )}
      <PrototypeNote />
    </>
  );
}

/* ---------- Wishlist and reviews ---------- */

export function WishlistView() {
  const { status, rows, retry } = useList<WishlistRow>(accountAdapter.listWishlist);
  return (
    <>
      <AccountHeading title="My wishlist" />
      {status === "loading" ? (
        <Loading />
      ) : status === "error" ? (
        <LoadError what="your wishlist" retry={retry} />
      ) : rows.length === 0 ? (
        <AccountEmpty icon="heart" title="Your wishlist is empty" body="Save products you like so you can find them easily later." action={<ButtonLink href={`${BASE}/horse-rosettes`} variant="primary">Explore products</ButtonLink>} />
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {rows.map((w) => (
            <li key={w.id} className="grid content-start gap-3 rounded-lg border border-line bg-surface p-3">
              <div className="grid aspect-square place-items-center rounded-md bg-surface-sunken p-3">{w.art ? <RosetteArt spec={w.art} className="h-full w-auto" /> : null}</div>
              <div className="px-1">
                <Link href={`${BASE}${w.href}`} className="text-body-sm font-semibold text-fg no-underline hover:underline">
                  {w.name}
                </Link>
                <p className="ds-numeric text-body-sm text-fg-secondary">From {formatMoney(w.price)} / piece</p>
              </div>
            </li>
          ))}
        </ul>
      )}
      <PrototypeNote />
    </>
  );
}

function Stars({ rating }: { rating: number }) {
  return (
    <span className="inline-flex items-center gap-0.5 text-brand-yellow" aria-label={`${rating} out of 5`}>
      {Array.from({ length: 5 }, (_, i) => (
        <Icon key={i} name="star" size={18} className={cx(i < rating ? "[--ds-icon-fill:1]" : "text-fg-disabled")} />
      ))}
    </span>
  );
}

/** Reviews: the product, the rating and text with the date, and whether the shop has published it yet. */
export function ReviewsView() {
  const { status, rows, retry } = useList<ReviewRow>(accountAdapter.listReviews);
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(10);
  const shown = rows.slice((page - 1) * size, page * size);
  const badge = (r: ReviewRow) => (r.status === "approved" ? <Badge variant="success">Approved</Badge> : <Badge variant="warning">Pending</Badge>);
  return (
    <>
      <AccountHeading title="Reviews" />
      {status === "loading" ? (
        <Loading />
      ) : status === "error" ? (
        <LoadError what="your reviews" retry={retry} />
      ) : rows.length === 0 ? (
        <AccountEmpty icon="star" title="You haven't written any reviews yet" body="Reviews you write will appear here." />
      ) : (
        <>
          <div className="overflow-hidden rounded-lg border border-line">
            <div aria-hidden="true" className="hidden grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)_10rem] gap-6 bg-surface-alt px-4 py-3 text-label text-fg-secondary md:grid">
              <span>Products</span>
              <span>Reviews</span>
              <span className="text-right">Status</span>
            </div>
            <ul className="divide-y divide-line">
              {shown.map((r) => (
                <li key={r.id} className="grid gap-3 p-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)_10rem] md:items-center md:gap-6">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="grid h-16 w-16 flex-none place-items-center rounded-md bg-surface-sunken p-1">{r.art ? <RosetteArt spec={r.art} className="h-full w-auto" /> : null}</span>
                    <Link href={`${BASE}${r.href}`} className="text-body-sm font-semibold text-fg no-underline hover:underline">
                      {r.product}
                    </Link>
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <Stars rating={r.rating} />
                      <span className="ds-numeric text-caption text-fg-secondary">Posted on {formatDate(r.date)}</span>
                    </div>
                    <p className="mt-1 text-body-sm">{r.body}</p>
                  </div>
                  <div className="md:text-right">{badge(r)}</div>
                </li>
              ))}
            </ul>
          </div>
          <Pager total={rows.length} page={page} size={size} onPage={setPage} onSize={(n) => (setSize(n), setPage(1))} sizes={[10, 20, 50]} />
        </>
      )}
      <PrototypeNote />
    </>
  );
}
