"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Alert,
  Button,
  ButtonLink,
  Dialog,
  Field,
  Icon,
  Skeleton,
  StateMessage,
  TextInput,
} from "@/design-system";
import { cartAdapter } from "@/lib/cart/adapter";
import { calculateTotals } from "@/lib/cart/totals";
import { formatMoney } from "@/lib/format";
import { printColourName } from "@/lib/cart/motifs";
import { readSnapshot, writeSnapshot } from "@/lib/cart/prototypeStore";
import type {
  AppliedLogo,
  Cart,
  CartLine,
  DiscountState,
  PrintColourId,
} from "@/lib/cart/types";
import { BASE, HOME } from "../base";
import { CartLineCard } from "./CartLineCard";
import { CartSidebar } from "./CartSidebar";

const today = () => new Date().toISOString().slice(0, 10);

/** Full-colour calendar illustration for the empty date state (red top, white page, blue days; colours from the status palette). */
function CalendarArt() {
  const cell = (c: number, r: number) => {
    const tone =
      r === 0 && c >= 2
        ? "fill-status-info"
        : r === 1 && c === 1
          ? "fill-status-info opacity-60"
          : "fill-line";
    return (
      <rect
        key={`${c}-${r}`}
        x={14 + c * 11}
        y={30 + r * 9.5}
        width="8.5"
        height="7"
        rx="1.5"
        className={tone}
      />
    );
  };
  const cells = [0, 1, 2].flatMap((r) => [0, 1, 2, 3].map((c) => cell(c, r)));
  return (
    <svg aria-hidden="true" viewBox="0 0 72 72" width="100%" height="100%">
      <rect
        x="6"
        y="12"
        width="60"
        height="52"
        rx="7"
        className="fill-surface"
      />
      <path
        d="M6 19a7 7 0 0 1 7-7h46a7 7 0 0 1 7 7v10H6z"
        className="fill-status-error"
      />
      <rect
        x="18"
        y="5"
        width="5"
        height="14"
        rx="2.5"
        className="fill-line-strong"
      />
      <rect
        x="33.5"
        y="5"
        width="5"
        height="14"
        rx="2.5"
        className="fill-line-strong"
      />
      <rect
        x="49"
        y="5"
        width="5"
        height="14"
        rx="2.5"
        className="fill-line-strong"
      />
      {cells}
      <path
        d="M66 52v6a7 7 0 0 1-7 7h-6a7 7 0 0 0 7-7v-6z"
        className="fill-surface-soft"
        opacity="0.9"
      />
    </svg>
  );
}

/** Free shipping rule published on the live shop: order value over SEK 3,750, ordered at least 30 days before the products are needed. */
const FREE_SHIPPING_FROM = 3750;

const parts = (iso: string) => {
  const d = new Date(`${iso}T00:00:00`);
  return {
    month: d.toLocaleDateString("en-GB", { month: "short" }).toUpperCase(),
    day: String(d.getDate()),
    weekday: d.toLocaleDateString("en-GB", { weekday: "long" }),
  };
};

/**
 * Banner above the cart: progress towards free shipping on the left, the requested delivery date on the right.
 * The date is a request, never a promise: past dates are rejected and no lead time is calculated (no confirmed rules).
 */
function ShippingAndDelivery({
  subtotal,
  currency,
  value,
  onChange,
}: {
  subtotal: number;
  currency: string;
  value?: string;
  onChange: (v: string | undefined) => void;
}) {
  const [touched, setTouched] = useState(false);
  const error =
    value && value < today() ? "Choose today or a later date." : undefined;
  const away = Math.max(0, FREE_SHIPPING_FROM - subtotal);
  const pct = Math.min(100, Math.round((subtotal / FREE_SHIPPING_FROM) * 100));
  const money = (n: number) =>
    formatMoney({ amount: n, currency: currency as "SEK" });
  const cal = value && !error ? parts(value) : null;
  return (
    <section
      aria-label="Free shipping and delivery date"
      className="ds-inverse grid gap-6 rounded-xl bg-surface-inverse p-5 text-fg-inverse sm:p-6 md:grid-cols-2 md:gap-0"
    >
      <div className="grid content-center gap-3 md:pr-8">
        <div className="flex items-center gap-4">
          <span
            aria-hidden="true"
            className="grid h-12 w-12 flex-none place-items-center rounded-lg bg-surface-inverse-raised text-brand-yellow"
          >
            <Icon name="truck" size={26} />
          </span>
          <h2 className="text-h4 text-fg-inverse">Free shipping</h2>
        </div>
        <p className="text-body-sm font-semibold">
          {away > 0
            ? `${money(away)} away from free shipping`
            : "Your order value is over the free shipping limit"}
        </p>
        <div
          role="progressbar"
          aria-label="Progress towards free shipping"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={pct}
          className="h-2.5 overflow-hidden rounded-pill bg-surface-inverse-raised"
        >
          <div
            className="h-full rounded-pill bg-brand-yellow transition-[width] duration-slow ease-standard"
            style={{ width: `${pct}%` }}
          />
        </div>
        <p className="text-caption text-fg-inverse-muted">
          Free over {money(FREE_SHIPPING_FROM)} when ordered at least 30 days
          ahead.
        </p>
      </div>

      <div className="grid items-center gap-4 border-t border-line-inverse pt-6 sm:grid-cols-[auto_minmax(0,1fr)] md:border-l md:border-t-0 md:pl-8 md:pt-0">
        {cal ? (
          <label
            htmlFor="delivery-date"
            className="group relative block w-28 cursor-pointer overflow-hidden rounded-lg bg-surface text-center text-fg shadow-sm"
          >
            <span className="block bg-brand-yellow py-1 text-label font-bold tracking-wide text-fg-on-accent">
              {cal.month}
            </span>
            <span className="ds-numeric block pt-2 text-h1 leading-none">
              {cal.day}
            </span>
            <span className="block px-1 pb-3 pt-1 text-body-sm text-fg-secondary">
              {cal.weekday}
            </span>
            <span className="sr-only">Requested delivery date</span>
          </label>
        ) : (
          <label
            htmlFor="delivery-date"
            className="grid h-20 w-20 cursor-pointer place-items-center sm:h-24 sm:w-24"
          >
            <CalendarArt />
            <span className="sr-only">Choose a requested delivery date</span>
          </label>
        )}
        <div className="grid min-w-0 gap-2">
          <h2 className="text-h5 text-fg-inverse">Requested delivery date</h2>
          <div className="w-full max-w-[16rem] text-fg">
            <Field
              id="delivery-date"
              label="Requested delivery date"
              hideLabel
              error={touched ? error : undefined}
            >
              <TextInput
                id="delivery-date"
                type="date"
                min={today()}
                value={value ?? ""}
                onChange={(e) => onChange(e.target.value || undefined)}
                onBlur={() => setTouched(true)}
                aria-invalid={touched && error ? true : undefined}
                aria-describedby={
                  touched && error
                    ? "delivery-date-error"
                    : "delivery-date-help"
                }
              />
            </Field>
          </div>
          <p
            id="delivery-date-help"
            className="text-body-sm text-fg-inverse-muted"
          >
            It is a request, not a confirmed delivery date. We confirm delivery
            with your order.
          </p>
        </div>
      </div>
    </section>
  );
}

function LoadingState() {
  return (
    <div role="status" aria-label="Loading your cart" className="grid gap-4">
      <Skeleton className="h-24 w-full rounded-lg" />
      {[0, 1, 2].map((i) => (
        <Skeleton key={i} className="h-44 w-full rounded-lg" />
      ))}
    </div>
  );
}

/**
 * The cart. Prototype state lives in this component (mock adapter, nothing is saved or sent anywhere), and the
 * notice at the top says so. Quantity changes are applied at once and rolled back with a retry if the adapter reports a failure.
 */
export function CartPage() {
  const [cart, setCart] = useState<Cart | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [pending, setPending] = useState<Record<string, boolean>>({});
  const [errors, setErrors] = useState<
    Record<string, { message: string; retryQty: number }>
  >({});
  const [discount, setDiscount] = useState<DiscountState | null>(null);
  const [removed, setRemoved] = useState<{
    line: CartLine;
    index: number;
  } | null>(null);
  const [colourApplied, setColourApplied] = useState<{
    colour: PrintColourId;
    prev: Record<string, PrintColourId>;
  } | null>(null);
  const [live, setLive] = useState("");
  const [totalsDown, setTotalsDown] = useState(false);

  /* Checkout reads the cart as it is left here (prototype: this browser tab only). */
  useEffect(() => {
    if (cart) writeSnapshot({ cart, discount });
  }, [cart, discount]);

  const load = useCallback(() => {
    setLoadError(false);
    setCart(null);
    cartAdapter.getCart().then(
      (c) => {
        setCart(c);
        setDiscount(readSnapshot()?.discount ?? null);
      },
      () => setLoadError(true),
    );
  }, []);
  useEffect(load, [load]);

  const totals = useMemo(() => {
    const t = cart ? calculateTotals(cart, discount) : null;
    return t && totalsDown ? { ...t, status: "unavailable" as const } : t;
  }, [cart, discount, totalsDown]);

  const patchLine = (id: string, fn: (l: CartLine) => CartLine) =>
    setCart((c) =>
      c ? { ...c, lines: c.lines.map((l) => (l.id === id ? fn(l) : l)) } : c,
    );

  async function setQuantity(id: string, quantity: number) {
    const before = cart?.lines.find((l) => l.id === id)?.quantity ?? quantity;
    patchLine(id, (l) => ({ ...l, quantity }));
    setPending((p) => ({ ...p, [id]: true }));
    setErrors((e) =>
      Object.fromEntries(Object.entries(e).filter(([k]) => k !== id)),
    );
    const r = await cartAdapter.setQuantity(id, quantity);
    setPending((p) => ({ ...p, [id]: false }));
    if (!r.ok) {
      patchLine(id, (l) => ({ ...l, quantity: before }));
      setErrors((e) => ({
        ...e,
        [id]: { message: r.message, retryQty: quantity },
      }));
    }
  }

  async function removeLine(id: string) {
    if (!cart) return;
    const index = cart.lines.findIndex((l) => l.id === id);
    const line = cart.lines[index];
    if (!line) return;
    setPending((p) => ({ ...p, [id]: true }));
    await cartAdapter.removeLine(id);
    setCart((c) =>
      c ? { ...c, lines: c.lines.filter((l) => l.id !== id) } : c,
    );
    setPending((p) => ({ ...p, [id]: false }));
    setRemoved({ line, index });
    setLive(`${line.product.name} removed from your cart.`);
  }

  async function undoRemove() {
    if (!removed) return;
    const { line, index } = removed;
    await cartAdapter.restoreLine(line, index);
    setCart((c) =>
      c
        ? {
            ...c,
            lines: [...c.lines.slice(0, index), line, ...c.lines.slice(index)],
          }
        : c,
    );
    setRemoved(null);
    setLive(`${line.product.name} restored.`);
  }

  async function clearCart() {
    await cartAdapter.clear();
    setCart((c) => (c ? { ...c, lines: [] } : c));
    setRemoved(null);
    setLive("Your cart is empty.");
  }

  const setLogo = (id: string, logo: AppliedLogo | null) =>
    patchLine(id, (l) => ({ ...l, logo: logo ?? undefined }));
  const setColour = (id: string, colour: PrintColourId) =>
    patchLine(id, (l) => (l.logo ? { ...l, logo: { ...l.logo, colour } } : l));
  /** Only rows that have a logo AND whose product is marked colour-compatible change. Everything else is left alone. */
  const applyColourToAll = (sourceId: string) => {
    const colour = cart?.lines.find((l) => l.id === sourceId)?.logo?.colour;
    if (!colour || !cart) return;
    const targets = cart.lines.filter(
      (l) =>
        l.id !== sourceId &&
        l.logo &&
        l.product.logoColourCompatible &&
        l.logo.colour !== colour,
    );
    if (targets.length === 0) {
      setColourApplied(null);
      return setLive(
        "The other compatible rosettes already use this print colour.",
      );
    }
    const prev = Object.fromEntries(targets.map((l) => [l.id, l.logo!.colour]));
    setCart((c) =>
      c
        ? {
            ...c,
            lines: c.lines.map((l) =>
              prev[l.id] ? { ...l, logo: { ...l.logo!, colour } } : l,
            ),
          }
        : c,
    );
    setColourApplied({ colour, prev });
    setLive(
      `Print colour applied to ${targets.length} compatible ${targets.length === 1 ? "rosette" : "rosettes"}.`,
    );
  };
  const undoColour = () => {
    if (!colourApplied) return;
    const { prev } = colourApplied;
    setCart((c) =>
      c
        ? {
            ...c,
            lines: c.lines.map((l) =>
              prev[l.id] && l.logo
                ? { ...l, logo: { ...l.logo, colour: prev[l.id]! } }
                : l,
            ),
          }
        : c,
    );
    setColourApplied(null);
    setLive("Print colours restored.");
  };

  if (loadError)
    return (
      <StateMessage
        tone="error"
        title="We couldn't load your cart"
        body="Check your connection and try again."
        action={
          <Button variant="primary" onClick={load}>
            Try again
          </Button>
        }
      />
    );
  if (!cart || !totals) return <LoadingState />;

  const isEmpty = cart.lines.length === 0;

  return (
    <div className="grid gap-6">
      <p role="status" aria-live="polite" className="sr-only">
        {live}
      </p>
      {colourApplied ? (
        <Alert
          tone="success"
          action={
            <Button
              variant="outline"
              size="sm"
              iconStart="undo"
              onClick={undoColour}
            >
              Undo
            </Button>
          }
        >
          {`${printColourName(colourApplied.colour)} applied to ${Object.keys(colourApplied.prev).length} compatible ${Object.keys(colourApplied.prev).length === 1 ? "rosette" : "rosettes"}. Logos and motifs were not changed.`}
        </Alert>
      ) : null}

      {removed ? (
        <Alert
          tone="success"
          action={
            <Button
              variant="outline"
              size="sm"
              iconStart="undo"
              onClick={undoRemove}
            >
              Undo
            </Button>
          }
        >
          {removed.line.product.name} was removed from your cart.
        </Alert>
      ) : null}

      {isEmpty ? (
        <StateMessage
          icon="bag"
          title="Your cart is empty"
          body="Browse our rosettes, trophies and medals, or design your own rosette."
          action={
            <div className="flex flex-wrap justify-center gap-3">
              <ButtonLink href={HOME} variant="primary">
                Continue shopping
              </ButtonLink>
              <ButtonLink href={`${BASE}/design-your-own`} variant="outline">
                Design your own rosette
              </ButtonLink>
            </div>
          }
        />
      ) : (
        <>
          <ShippingAndDelivery
            subtotal={cart.lines.reduce(
              (s, l) => s + l.unitPrice.amount * l.quantity,
              0,
            )}
            currency={cart.lines[0]?.unitPrice.currency ?? "SEK"}
            value={cart.requestedDelivery}
            onChange={(v) => {
              setCart((c) => (c ? { ...c, requestedDelivery: v } : c));
              cartAdapter.setRequestedDelivery(v);
            }}
          />
          <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_21rem] lg:gap-8 xl:grid-cols-[minmax(0,1fr)_23rem]">
            <div className="grid min-w-0 gap-6">
              <ul aria-label="Cart items" className="grid gap-4">
                {cart.lines.map((line) => (
                  <CartLineCard
                    key={line.id}
                    line={line}
                    pending={!!pending[line.id]}
                    error={errors[line.id]?.message}
                    compatibleOthers={
                      cart.lines.filter(
                        (l) =>
                          l.id !== line.id &&
                          l.logo &&
                          l.product.logoColourCompatible,
                      ).length
                    }
                    editHref={`${BASE}/design-your-own?article=${line.product.articleNumber}`}
                    onQuantity={(q) => setQuantity(line.id, q)}
                    onRetry={() =>
                      setQuantity(
                        line.id,
                        errors[line.id]?.retryQty ?? line.quantity,
                      )
                    }
                    onRemove={() => removeLine(line.id)}
                    onLogo={(logo) => setLogo(line.id, logo)}
                    onColour={(c) => setColour(line.id, c)}
                    onApplyColourToAll={() => applyColourToAll(line.id)}
                  />
                ))}
              </ul>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <ButtonLink
                  href={HOME}
                  variant="outline"
                  iconStart="chevron-left"
                >
                  Continue shopping
                </ButtonLink>
                <Dialog
                  title="Clear your cart?"
                  description="This removes every item and its logo choices."
                  trigger={(open) => (
                    <Button variant="outline" iconStart="trash" onClick={open}>
                      Clear cart
                    </Button>
                  )}
                  footer={(close) => (
                    <>
                      <Button variant="outline" onClick={close}>
                        Keep my cart
                      </Button>
                      <Button
                        variant="destructive"
                        onClick={() => {
                          clearCart();
                          close();
                        }}
                      >
                        Clear cart
                      </Button>
                    </>
                  )}
                >
                  <p className="text-body text-fg-secondary">
                    You can&apos;t undo this once the cart is cleared.
                  </p>
                </Dialog>
              </div>
            </div>

            <CartSidebar
              totals={totals}
              discount={discount}
              onDiscount={setDiscount}
              onRetryTotals={() => setTotalsDown(false)}
              checkoutHref={`${BASE}/checkout`}
            />
          </div>
        </>
      )}
    </div>
  );
}
