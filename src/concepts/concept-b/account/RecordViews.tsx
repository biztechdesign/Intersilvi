"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Alert, Button, ButtonLink, Skeleton, cx } from "@/design-system";
import { accountAdapter, type DesignRow, type Loaded, type OrderRow, type ReviewRow, type WishlistRow } from "@/lib/account/adapter";
import { formatMoney } from "@/lib/format";
import { BASE } from "../base";
import { AccountEmpty, AccountHeading } from "./parts";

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

function Loading() {
  return (
    <div role="status" aria-live="polite" className="grid gap-3">
      <span className="sr-only">Loading</span>
      <Skeleton className="h-20 w-full rounded-lg" />
      <Skeleton className="h-20 w-full rounded-lg" />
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

function Filters<T extends string>({ options, value, onChange, label }: { options: { id: T; label: string }[]; value: T; onChange: (v: T) => void; label: string }) {
  return (
    <div role="group" aria-label={label} className="mb-5 flex flex-wrap gap-2">
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          aria-pressed={value === o.id}
          onClick={() => onChange(o.id)}
          className={cx(
            "min-h-10 rounded-full px-4 text-body-sm font-semibold transition-colors duration-fast focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus",
            value === o.id ? "bg-action-primary text-fg-inverse" : "bg-surface-soft text-fg hover:bg-action-secondary-hover",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** My orders: one place for current and past orders (order history is the Completed filter). */
export function OrdersView() {
  const { status, rows, retry } = useList<OrderRow>(accountAdapter.listOrders);
  const [filter, setFilter] = useState<"all" | "active" | "completed">("all");
  const shown = rows.filter((r) => filter === "all" || r.status === filter);
  return (
    <>
      <AccountHeading title="My orders" description="Follow your current orders and look back at earlier ones." />
      {status === "loading" ? <Loading /> : status === "error" ? <LoadError what="your orders" retry={retry} /> : (
        <>
          <Filters label="Filter orders" value={filter} onChange={setFilter} options={[{ id: "all", label: "All" }, { id: "active", label: "Active" }, { id: "completed", label: "Completed" }]} />
          {shown.length === 0 ? (
            <AccountEmpty icon="receipt" title={rows.length === 0 ? "You haven't placed any orders yet" : "No orders match this filter"} body={rows.length === 0 ? "Your orders will appear here once you have placed one." : undefined} action={rows.length === 0 ? <ButtonLink href={`${BASE}/horse-rosettes`} variant="primary">Explore products</ButtonLink> : <Button variant="outline" onClick={() => setFilter("all")}>Show all orders</Button>} />
          ) : (
            <ul className="grid gap-3">
              {shown.map((o) => (
                <li key={o.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line bg-surface p-4">
                  <div>
                    <p className="ds-numeric font-semibold">Order {o.number}</p>
                    <p className="text-body-sm text-fg-secondary">{o.date} · {o.items} {o.items === 1 ? "item" : "items"} · {o.statusLabel}</p>
                  </div>
                  <p className="ds-numeric font-semibold">{formatMoney(o.total)}</p>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </>
  );
}

/** My designs: saved drafts and completed designs in one module. */
export function DesignsView() {
  const { status, rows, retry } = useList<DesignRow>(accountAdapter.listDesigns);
  const [filter, setFilter] = useState<"all" | "draft" | "completed">("all");
  const shown = rows.filter((r) => filter === "all" || r.status === filter);
  return (
    <>
      <AccountHeading title="My designs" description="Continue a saved design or find one you have already completed." action={<ButtonLink href={`${BASE}/design-your-own`} variant="outline">Design your own rosette</ButtonLink>} />
      {status === "loading" ? <Loading /> : status === "error" ? <LoadError what="your designs" retry={retry} /> : (
        <>
          <Filters label="Filter designs" value={filter} onChange={setFilter} options={[{ id: "all", label: "All" }, { id: "draft", label: "Saved drafts" }, { id: "completed", label: "Completed" }]} />
          {shown.length === 0 ? (
            <AccountEmpty icon="draw" title={rows.length === 0 ? "No designs yet" : "No designs match this filter"} body={rows.length === 0 ? "Designs you save in the rosette designer will appear here." : undefined} action={rows.length === 0 ? <ButtonLink href={`${BASE}/design-your-own`} variant="primary">Design your own rosette</ButtonLink> : <Button variant="outline" onClick={() => setFilter("all")}>Show all designs</Button>} />
          ) : (
            <ul className="grid gap-3 sm:grid-cols-2">
              {shown.map((d) => (
                <li key={d.id} className="rounded-lg border border-line bg-surface p-4">
                  <p className="font-semibold">{d.name}</p>
                  <p className="text-body-sm text-fg-secondary">{d.product} · Updated {d.updated}</p>
                  <Link href={d.href} className="mt-2 inline-block text-body-sm font-semibold text-fg-link">{d.status === "draft" ? "Continue designing" : "View design"}</Link>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </>
  );
}

export function WishlistView() {
  const { status, rows, retry } = useList<WishlistRow>(accountAdapter.listWishlist);
  return (
    <>
      <AccountHeading title="My wishlist" description="Products you have saved to find again later." />
      {status === "loading" ? <Loading /> : status === "error" ? <LoadError what="your wishlist" retry={retry} /> : rows.length === 0 ? (
        <AccountEmpty icon="heart" title="Your wishlist is empty" body="Save products you like so you can find them easily later." action={<ButtonLink href={`${BASE}/horse-rosettes`} variant="primary">Explore products</ButtonLink>} />
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {rows.map((w) => (
            <li key={w.id} className="rounded-lg border border-line bg-surface p-4">
              <Link href={w.href} className="font-semibold text-fg-link">{w.name}</Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

export function ReviewsView() {
  const { status, rows, retry } = useList<ReviewRow>(accountAdapter.listReviews);
  return (
    <>
      <AccountHeading title="Reviews" description="The reviews you have written about our products." />
      {status === "loading" ? <Loading /> : status === "error" ? <LoadError what="your reviews" retry={retry} /> : rows.length === 0 ? (
        <AccountEmpty icon="star" title="You haven't written any reviews yet" body="Reviews you write will appear here." />
      ) : (
        <ul className="grid gap-3">
          {rows.map((r) => (
            <li key={r.id} className="rounded-lg border border-line bg-surface p-4">
              <p className="font-semibold">{r.product}</p>
              <p className="text-body-sm text-fg-secondary">{r.rating} out of 5 · {r.date}</p>
              <p className="mt-2 text-body">{r.body}</p>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
