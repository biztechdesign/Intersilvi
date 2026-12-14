"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Breadcrumbs, Icon, cx, type IconName } from "@/design-system";
import { AUTH_ROUTES } from "@/lib/auth/config";
import { BASE, HOME } from "../base";

/**
 * Account navigation, in the order of the client's current site. My orders are web shop orders (with reorder); Order history
 * is every order on the account, including those taken by phone or email. My saved designs are unfinished designs from the
 * designer; My designs are finished ones. See docs/ACCOUNT.md.
 */
export const ACCOUNT_NAV: { href: string; label: string; icon: IconName; exact?: boolean }[] = [
  { href: "/account", label: "Dashboard", icon: "dashboard", exact: true },
  { href: "/account/information", label: "Account information", icon: "user" },
  { href: "/account/addresses", label: "Address book", icon: "pin" },
  { href: "/account/orders", label: "My orders", icon: "receipt" },
  { href: "/account/wishlist", label: "My wishlist", icon: "heart" },
  { href: "/account/reviews", label: "Reviews", icon: "star" },
  { href: "/account/designs", label: "My designs", icon: "draw" },
  { href: "/account/saved-designs", label: "My saved designs", icon: "bookmark" },
  { href: "/account/subscription", label: "Subscription", icon: "mail" },
  { href: "/account/logos", label: "My logo", icon: "image" },
  { href: "/account/manage-subaccounts", label: "Manage subaccounts", icon: "groups" },
  { href: "/account/find-subaccounts", label: "Find subaccounts", icon: "search" },
  { href: "/account/order-history", label: "Order history", icon: "clock" },
];

function NavList({ pathname, onNavigate }: { pathname: string; onNavigate?: () => void }) {
  const active = (n: (typeof ACCOUNT_NAV)[number]) => (n.exact ? pathname === `${BASE}${n.href}` || pathname === `${BASE}${n.href}/` : pathname.startsWith(`${BASE}${n.href}`));
  return (
    <ul className="grid gap-1">
      {ACCOUNT_NAV.map((n) => {
        const on = active(n);
        return (
          <li key={n.href}>
            <Link
              href={`${BASE}${n.href}`}
              aria-current={on ? "page" : undefined}
              onClick={onNavigate}
              className={cx(
                "flex min-h-11 items-center gap-3 rounded-md px-3 text-body-sm no-underline transition-colors duration-fast focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus",
                on ? "bg-surface-inverse font-semibold text-fg-inverse" : "text-fg hover:bg-surface-soft",
              )}
            >
              <Icon name={n.icon} size={20} className="flex-none" />
              {n.label}
            </Link>
          </li>
        );
      })}
      <li className="mt-2 border-t border-line pt-2">
        <Link
          href={`${BASE}${AUTH_ROUTES.login}`}
          className="flex min-h-11 items-center gap-3 rounded-md px-3 text-body-sm text-fg-secondary no-underline hover:bg-surface-soft hover:text-fg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
        >
          <Icon name="logout" size={20} className="flex-none" />
          Sign out
        </Link>
      </li>
    </ul>
  );
}

/** The shared My account frame: breadcrumb, a sidebar from 1024px, and a compact menu on smaller screens. */
export function AccountShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const current = ACCOUNT_NAV.find((n) => (n.exact ? pathname.replace(/\/$/, "") === `${BASE}${n.href}` : pathname.startsWith(`${BASE}${n.href}`)));

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        button.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const crumbs = [{ label: "Home", href: HOME }, ...(current && !current.exact ? [{ label: "My account", href: `${BASE}/account` }, { label: current.label }] : [{ label: "My account" }])];

  return (
    <div className="ds-container grid gap-6 py-6 lg:py-8">
      <Breadcrumbs items={crumbs} />
      <div className="grid items-start gap-6 lg:grid-cols-[15.5rem_minmax(0,1fr)] lg:gap-8">
        {/* Phones and tablets: a menu button that names the current section. */}
        <div className="lg:hidden">
          <button
            ref={button}
            type="button"
            aria-expanded={open}
            aria-controls="account-menu"
            onClick={() => setOpen((o) => !o)}
            className="flex min-h-12 w-full items-center justify-between gap-3 rounded-lg border border-line bg-surface px-4 text-left text-body-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
          >
            <span className="flex items-center gap-3">
              <Icon name={current?.icon ?? "user"} size={20} />
              {current?.label ?? "My account"}
            </span>
            <Icon name="chevron-down" size={18} className={cx("transition-transform", open && "rotate-180")} />
          </button>
          {open ? (
            <nav id="account-menu" aria-label="My account" className="mt-2 rounded-lg border border-line bg-surface p-2">
              <NavList pathname={pathname} onNavigate={() => setOpen(false)} />
            </nav>
          ) : null}
        </div>

        <nav aria-label="My account" className="hidden rounded-lg bg-surface-alt p-3 lg:sticky lg:top-28 lg:block">
          <NavList pathname={pathname} />
        </nav>

        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );
}
