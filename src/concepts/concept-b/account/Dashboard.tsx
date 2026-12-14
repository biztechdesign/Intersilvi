"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Button, ButtonLink, Icon, Skeleton, type IconName } from "@/design-system";
import { accountAdapter, type OrderRow } from "@/lib/account/adapter";
import { useAccountStore } from "@/lib/account/store";
import { formatMoney } from "@/lib/format";
import { BASE } from "../base";
import { AccountEmpty, AccountHeading, AccountPanel, PrototypeNote } from "./parts";
import { OrderStatusBadge, formatDate } from "./RecordViews";

const SHORTCUTS: { href: string; label: string; icon: IconName }[] = [
  { href: "/account/information", label: "Edit personal information", icon: "user" },
  { href: "/account/addresses", label: "Manage addresses", icon: "pin" },
  { href: "/account/orders", label: "View orders", icon: "receipt" },
  { href: "/account/order-history", label: "Order history", icon: "clock" },
  { href: "/account/subscription", label: "Subscription", icon: "mail" },
];

/**
 * Dashboard: a short summary and shortcuts, never a copy of the other modules. Recent orders, the default addresses and a few
 * links. Everything comes from the same sources as the section pages, so nothing here is invented.
 */
export function Dashboard() {
  const { ready, profile, addresses, logos } = useAccountStore();
  const [orders, setOrders] = useState<{ status: "loading" | "ready" | "error"; rows: OrderRow[] }>({ status: "loading", rows: [] });
  const load = () => {
    setOrders({ status: "loading", rows: [] });
    accountAdapter.listOrders().then((r) => setOrders(r.ok ? { status: "ready", rows: r.value.slice(0, 3) } : { status: "error", rows: [] }));
  };
  useEffect(load, []);

  const name = [profile.firstName, profile.lastName].filter(Boolean).join(" ");
  const shipping = addresses.find((a) => a.defaultShipping);
  const billing = addresses.find((a) => a.defaultBilling);
  const initials = (profile.firstName[0] ?? "") + (profile.lastName[0] ?? "");

  const addr = (label: string, a?: (typeof addresses)[number]) => (
    <div className="min-w-0">
      <h3 className="text-label text-fg-secondary">{label}</h3>
      {a ? (
        <address className="mt-1 not-italic text-body-sm [overflow-wrap:anywhere]">
          <span className="block font-semibold">
            {a.firstName} {a.lastName}
          </span>
          {a.street}, {a.postalCode} {a.city}, {a.country}
        </address>
      ) : (
        <p className="mt-1 text-body-sm text-fg-secondary">Not set</p>
      )}
    </div>
  );

  return (
    <>
      <AccountHeading title="My account" />
      <div className="grid gap-6">
        <section aria-label="Account summary" className="flex flex-wrap items-center gap-4 rounded-lg bg-surface-alt p-4 sm:p-5">
          <span aria-hidden="true" className="grid h-14 w-14 flex-none place-items-center rounded-full bg-surface-inverse text-h5 font-bold uppercase text-fg-inverse">
            {initials || <Icon name="user" size={26} />}
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-h4 [overflow-wrap:anywhere]">{ready && name ? `Welcome, ${profile.firstName}` : "Welcome"}</p>
            <p className="text-body-sm text-fg-secondary [overflow-wrap:anywhere]">{profile.email || "Add your name and email address in Account information."}</p>
          </div>
          <ButtonLink href={`${BASE}/account/information`} variant="outline" size="sm">
            Edit information
          </ButtonLink>
        </section>

        <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
          <AccountPanel id="dash-orders" title="Recent orders">
            {orders.status === "loading" ? (
              <Skeleton className="h-16 w-full rounded-md" />
            ) : orders.status === "error" ? (
              <div className="flex flex-wrap items-center gap-3 text-body-sm">
                <span>We couldn&apos;t load your orders.</span>
                <Button variant="outline" size="sm" onClick={load}>
                  Try again
                </Button>
              </div>
            ) : orders.rows.length === 0 ? (
              <AccountEmpty icon="receipt" title="No orders yet" body="Your latest orders will appear here." action={<ButtonLink href={`${BASE}/horse-rosettes`} variant="primary" size="sm">Explore products</ButtonLink>} />
            ) : (
              <ul className="grid divide-y divide-line">
                {orders.rows.map((o) => (
                  <li key={o.id} className="flex flex-wrap items-center justify-between gap-2 py-3 first:pt-0 last:pb-0">
                    <div>
                      <p className="ds-numeric text-body-sm font-semibold">Order {o.number}</p>
                      <p className="ds-numeric text-caption text-fg-secondary">{formatDate(o.date)}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <OrderStatusBadge status={o.status} />
                      <p className="ds-numeric text-body-sm font-semibold">{formatMoney(o.total)}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            {orders.rows.length > 0 ? (
              <Link href={`${BASE}/account/orders`} className="text-body-sm font-semibold text-fg-link">
                View all orders
              </Link>
            ) : null}
          </AccountPanel>

          <div className="grid gap-6">
            <AccountPanel id="dash-addresses" title="Default addresses">
              <div className="grid gap-4">
                {addr("Shipping", shipping)}
                {addr("Billing", billing)}
              </div>
              <Link href={`${BASE}/account/addresses`} className="text-body-sm font-semibold text-fg-link">
                {addresses.length ? "View address book" : "Add an address"}
              </Link>
            </AccountPanel>

            <AccountPanel id="dash-links" title="Quick links">
              <ul className="grid gap-1">
                {SHORTCUTS.map((s) => (
                  <li key={s.href}>
                    <Link href={`${BASE}${s.href}`} className="flex min-h-11 items-center gap-3 rounded-md px-2 text-body-sm font-semibold text-fg no-underline hover:bg-surface-soft">
                      <Icon name={s.icon} size={20} className="text-fg-link" />
                      {s.label}
                    </Link>
                  </li>
                ))}
                {logos.length ? (
                  <li>
                    <Link href={`${BASE}/account/logos`} className="flex min-h-11 items-center gap-3 rounded-md px-2 text-body-sm font-semibold text-fg no-underline hover:bg-surface-soft">
                      <Icon name="image" size={20} className="text-fg-link" />
                      My logo ({logos.length})
                    </Link>
                  </li>
                ) : null}
              </ul>
            </AccountPanel>
          </div>
        </div>
      </div>
      <PrototypeNote />
    </>
  );
}
