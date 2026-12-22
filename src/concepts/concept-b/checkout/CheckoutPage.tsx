"use client";

import Link from "next/link";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import {
  Alert,
  Breadcrumbs,
  Button,
  ButtonLink,
  Checkbox,
  Field,
  Icon,
  Panel,
  Radio,
  Select,
  Skeleton,
  StateMessage,
  TextInput,
  cx,
  describedBy,
} from "@/design-system";
import { RosetteArt } from "@/components/art/RosetteArt";
import { cartAdapter } from "@/lib/cart/adapter";
import { readSnapshot } from "@/lib/cart/prototypeStore";
import { logoPrintName } from "@/lib/cart/motifs";
import { calculateTotals, lineTotal } from "@/lib/cart/totals";
import type { Cart, DiscountState } from "@/lib/cart/types";
import { checkoutAdapter } from "@/lib/checkout/adapter";
import type {
  Address,
  PaymentMethod,
  PickupPoint,
  ShippingMethod,
} from "@/lib/checkout/types";
import type { Money } from "@/lib/commerce/types";
import { emailError } from "@/lib/auth/validate";
import { useAccountStore, type SavedAddress } from "@/lib/account/store";
import { formatMoney } from "@/lib/format";
import { BASE, HOME } from "../base";
import { AddressDialog, type Saved } from "../account/AddressesView";

/** The order needs the postal fields only; a second street line travels on the street line. */
const toAddress = (a: SavedAddress): Address => ({
  firstName: a.firstName,
  lastName: a.lastName,
  organisation: a.organisation,
  phone: a.phone,
  street: a.street2 ? `${a.street}, ${a.street2}` : a.street,
  postalCode: a.postalCode,
  city: a.city,
  country: a.country,
  region: a.region,
});

/** "Shipping" or "Billing" choice on an address card: a radio, so exactly one address is used for each. */
function UseChip({
  id,
  name,
  label,
  checked,
  onChange,
  who,
}: {
  id?: string;
  name: string;
  label: string;
  checked: boolean;
  onChange: () => void;
  who: string;
}) {
  /* The pill reads at 32px; the label around it keeps the 44px touch target (RESPONSIVE-GUIDELINES). */
  return (
    <label className="group -my-1.5 inline-flex min-h-11 cursor-pointer select-none items-center">
      <input
        id={id}
        type="radio"
        name={name}
        checked={checked}
        onChange={onChange}
        className="peer sr-only"
      />
      <span
        className={cx(
          "inline-flex h-8 items-center gap-1 rounded-full border px-3 text-body-sm font-semibold transition-colors duration-fast ease-standard peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-focus",
          checked
            ? "border-selected bg-selected text-fg-inverse"
            : "border-line bg-surface text-fg-secondary group-hover:border-fg-secondary group-hover:text-fg",
        )}
      >
        {checked ? <Icon name="check" size={14} /> : null}
        {label}
      </span>
      <span className="sr-only"> address: {who}</span>
    </label>
  );
}

/** Prototype only: adds the chosen delivery price to the total. Once connected, the backend's order total replaces this. */
const withShipping = (total: Money, shipping?: ShippingMethod): Money =>
  shipping?.price && shipping.price.currency === total.currency
    ? { ...total, amount: total.amount + shipping.price.amount }
    : total;

const longDate = (iso: string) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

/** One panel of the checkout: a title, a divider, then its content. */
function Section({
  title,
  id,
  children,
  aside,
}: {
  title: string;
  id: string;
  children: ReactNode;
  aside?: ReactNode;
}) {
  return (
    <Panel
      as="section"
      aria-labelledby={id}
      className="grid content-start gap-4 !p-card-sm"
    >
      <div className="flex items-center gap-3 border-b border-line pb-3">
        <h2 id={id} className="text-h5">
          {title}
        </h2>
        {aside ? (
          <div className="ml-auto whitespace-nowrap text-body-sm">{aside}</div>
        ) : null}
      </div>
      {children}
    </Panel>
  );
}

function Summary({
  cart,
  discount,
  shipping,
}: {
  cart: Cart;
  discount: DiscountState | null;
  shipping?: ShippingMethod;
}) {
  const totals = calculateTotals(cart, discount);
  const shippingPrice = shipping?.price;
  const totalExclVat = withShipping(totals.totalExclVat, shipping);
  return (
    <div className="grid gap-5">
      <ul className="grid divide-y divide-line">
        {cart.lines.map((l) => (
          <li
            key={l.id}
            className="grid grid-cols-[4.5rem_minmax(0,1fr)_auto] gap-x-3 py-4 first:pt-0 last:pb-0"
          >
            <div className="grid h-[4.5rem] w-[4.5rem] place-items-center overflow-hidden rounded-md bg-surface-sunken p-2">
              {l.product.art ? (
                <RosetteArt
                  spec={l.product.art}
                  label=""
                  className="h-full w-auto"
                />
              ) : (
                <Icon name="trophy" size={28} className="text-fg-muted" />
              )}
            </div>
            <div className="grid min-w-0 content-start gap-0.5 text-[0.8125rem] leading-snug text-fg-secondary">
              <p className="text-body-sm font-semibold text-fg">
                {l.product.name}
              </p>
              <p className="ds-numeric text-fg-secondary">
                {[
                  l.configuration?.sku ?? l.product.articleNumber,
                  ...l.product.specs,
                ].join(" · ")}
              </p>
              {l.product.variant ? <p>Ribbon: {l.product.variant}</p> : null}
              {l.configuration?.centreColourName ? (
                <p>Centre disc: {l.configuration.centreColourName}</p>
              ) : null}
              {l.product.acceptsLogo ? (
                <p>
                  {l.logo
                    ? `Logo: ${l.logo.label} · ${logoPrintName(l.logo)}`
                    : "No logo or motif"}
                </p>
              ) : null}
              <p>Qty {l.quantity}</p>
            </div>
            <p className="ds-numeric text-body font-semibold text-fg">
              {formatMoney(lineTotal(l.unitPrice, l.quantity))}
            </p>
          </li>
        ))}
      </ul>
      <dl className="overflow-hidden rounded-md border border-line bg-surface text-body-sm">
        {[
          { k: "Subtotal", v: formatMoney(totals.subtotal), strong: false },
          ...(totals.discount
            ? [
                {
                  k: `Discount (${discount?.code})`,
                  v: `−${formatMoney(totals.discount)}`,
                  strong: false,
                },
              ]
            : []),
          {
            k: "Shipping",
            v: shippingPrice ? formatMoney(shippingPrice) : "Pending",
            strong: false,
          },
          {
            k: "Order total excl. VAT",
            v: formatMoney(totalExclVat),
            strong: true,
          },
          { k: "Order total incl. VAT", v: "Pending", strong: true },
        ].map((r, i) => (
          <div
            key={r.k}
            className={cx(
              "flex items-baseline justify-between gap-4 px-4 py-3",
              i > 0 && "border-t border-line",
              r.strong && "text-body font-bold",
            )}
          >
            <dt className={r.strong ? "text-fg" : "text-fg-secondary"}>
              {r.k}
            </dt>
            <dd className="ds-numeric text-right">{r.v}</dd>
          </div>
        ))}
      </dl>
      {cart.requestedDelivery ? (
        <p className="rounded-md bg-surface-alt p-3 text-body-sm text-fg-secondary">
          <span className="font-semibold text-fg">
            Requested delivery: {longDate(cart.requestedDelivery)}.
          </span>{" "}
          This is a request. We confirm delivery with your order.
        </p>
      ) : null}
    </div>
  );
}

/**
 * Single-page checkout: customer, shipping address, delivery method, payment, then review. Every dependency on the
 * commerce backend goes through checkoutAdapter. Nothing is connected in the prototype, so delivery and payment methods
 * show a "not connected" state and placing an order cannot succeed. See docs/CHECKOUT.md.
 */
export function CheckoutPage() {
  const [cart, setCart] = useState<Cart | null>(null);
  const [discount, setDiscount] = useState<DiscountState | null>(null);
  const account = useAccountStore();
  const { addresses, saveAddress } = account;
  const [shipId, setShipId] = useState("");
  const [billId, setBillId] = useState("");
  const [addrNotice, setAddrNotice] = useState("");
  const [errors, setErrors] = useState<{
    address?: string;
    method?: string;
    pickup?: string;
    sms?: string;
    notifyEmail?: string;
    payment?: string;
    terms?: string;
  }>({});
  const [pickup, setPickup] = useState<{
    status: "idle" | "loading" | "ready" | "unavailable";
    list: PickupPoint[];
  }>({ status: "idle", list: [] });
  const [pickupId, setPickupId] = useState("");
  const [pickupPostal, setPickupPostal] = useState("");
  const [sms, setSms] = useState("");
  const [notifyEmail, setNotifyEmail] = useState("");
  const [methods, setMethods] = useState<{
    status: "idle" | "loading" | "ready" | "unavailable";
    list: ShippingMethod[];
  }>({ status: "idle", list: [] });
  const [payments, setPayments] = useState<{
    status: "loading" | "ready" | "unavailable";
    list: PaymentMethod[];
  }>({ status: "loading", list: [] });
  const [methodId, setMethodId] = useState("");
  const [paymentId, setPaymentId] = useState("");
  const [terms, setTerms] = useState(false);
  const [placing, setPlacing] = useState(false);
  const [result, setResult] = useState<{ message: string } | null>(null);
  const sample = checkoutAdapter.mode === "sample";
  const busy = useRef(false);
  const key = useRef(
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : String(Date.now()),
  );

  useEffect(() => {
    cartAdapter.getCart().then((c) => {
      setCart(c);
      setDiscount(readSnapshot()?.discount ?? null);
    });
    checkoutAdapter.listPaymentMethods().then((r) => {
      setPayments(
        r.ok
          ? { status: "ready", list: r.value }
          : { status: "unavailable", list: [] },
      );
      /* With a single payment method there is nothing to choose, so it is chosen. */
      const only = r.ok && r.value.length === 1 ? r.value[0] : undefined;
      if (only) setPaymentId(only.id);
    });
  }, []);

  const loadShipping = useCallback((country: string, postal: string) => {
    setMethods({ status: "loading", list: [] });
    checkoutAdapter
      .listShippingMethods(country, postal)
      .then((r) =>
        setMethods(
          r.ok
            ? { status: "ready", list: r.value }
            : { status: "unavailable", list: [] },
        ),
      );
  }, []);

  const selectedMethod = useMemo(
    () => methods.list.find((m) => m.id === methodId),
    [methods.list, methodId],
  );

  const shipAddr = addresses.find((a) => a.id === shipId);
  const billAddr = addresses.find((a) => a.id === billId);

  /* A new delivery address means new delivery options, so the choice made for the old address is dropped. */
  const chooseShip = useCallback((id: string) => {
    setShipId(id);
    setMethodId("");
    setPickup({ status: "idle", list: [] });
    setPickupId("");
    setErrors((p) => ({ ...p, address: undefined, method: undefined }));
  }, []);

  /* Delivery options follow the shipping address: they load as soon as one is chosen. */
  const shipCountry = shipAddr?.country;
  const shipPostal = shipAddr?.postalCode;
  const shipPhone = shipAddr?.phone;
  useEffect(() => {
    if (!shipCountry || !shipPostal) return;
    loadShipping(shipCountry, shipPostal);
    setPickupPostal(shipPostal);
    setSms(shipPhone ?? "");
  }, [shipId, shipCountry, shipPostal, shipPhone, loadShipping]);

  useEffect(() => {
    if (account.profile.email) setNotifyEmail(account.profile.email);
  }, [account.profile.email]);

  const loadPickup = useCallback(
    (methodId: string, country: string, postal: string) => {
      setPickup({ status: "loading", list: [] });
      setPickupId("");
      checkoutAdapter
        .listPickupPoints(methodId, country, postal)
        .then((r) => {
          setPickup(
            r.ok
              ? { status: "ready", list: r.value }
              : { status: "unavailable", list: [] },
          );
          /* The carrier lists the nearest point first; it is chosen, and the customer can change it. */
          const nearest = r.ok ? r.value[0] : undefined;
          if (nearest) setPickupId(nearest.id);
        });
    },
    [],
  );

  function chooseMethod(m: ShippingMethod) {
    setMethodId(m.id);
    setErrors((p) => ({ ...p, method: undefined }));
    if (m.pickup && pickup.status === "idle" && shipCountry && pickupPostal)
      loadPickup(m.id, shipCountry, pickupPostal);
  }

  /* Start from the account's default shipping and billing addresses; keep a choice that still exists. */
  useEffect(() => {
    const first = addresses[0];
    if (!account.ready || !first) return;
    if (!addresses.some((a) => a.id === shipId))
      chooseShip((addresses.find((a) => a.defaultShipping) ?? first).id);
    if (!addresses.some((a) => a.id === billId))
      setBillId((addresses.find((a) => a.defaultBilling) ?? first).id);
  }, [account.ready, addresses, shipId, billId, chooseShip]);

  function addAddress(a: Saved) {
    const id = `addr-${Date.now()}`;
    saveAddress({ ...a, id });
    chooseShip(id);
    if (a.makeDefaultBilling) setBillId(id);
    setAddrNotice(
      `Address added and chosen for shipping${a.makeDefaultBilling ? " and billing" : ""}.`,
    );
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy.current || !cart) return;
    const next = {
      address:
        !shipAddr || !billAddr
          ? "Add an address and choose it for shipping and billing."
          : undefined,
      method:
        methods.status === "ready" && !methodId
          ? "Choose a delivery method."
          : undefined,
      pickup:
        selectedMethod?.pickup && !pickupId
          ? "Choose a pickup point."
          : undefined,
      sms:
        selectedMethod?.notify?.includes("sms") &&
        !/^[+()\d\s-]{6,}$/.test(sms.trim())
          ? "Enter a mobile number like +46 70 123 45 67."
          : undefined,
      notifyEmail: selectedMethod?.notify?.includes("email")
        ? emailError(notifyEmail)
        : undefined,
      payment:
        payments.status === "ready" && !paymentId
          ? "Choose a payment method."
          : undefined,
      terms: terms
        ? undefined
        : "Confirm that you have read and agree to the terms and the privacy policy.",
    };
    setErrors(next);
    setResult(null);
    const firstId = next.address
      ? "co-add-address"
      : next.method
        ? "co-method"
        : next.pickup
          ? "co-pickup"
          : next.sms
            ? "co-sms"
            : next.notifyEmail
              ? "co-notify-email"
              : next.payment
                ? "co-payment-first"
                : next.terms
                  ? "co-terms"
                  : null;
    if (firstId || !shipAddr || !billAddr)
      return firstId && document.getElementById(firstId)?.focus();
    busy.current = true;
    setPlacing(true);
    const r = await checkoutAdapter.placeOrder({
      email: account.profile.email,
      shipping: toAddress(shipAddr),
      billing: shipAddr.id === billAddr.id ? "same" : toAddress(billAddr),
      vatNumber: billAddr.vatNumber || undefined,
      shippingMethodId: methodId,
      pickupPointId: selectedMethod?.pickup ? pickupId : undefined,
      notify: selectedMethod?.notify
        ? {
            sms: selectedMethod.notify.includes("sms") ? sms.trim() : undefined,
            email: selectedMethod.notify.includes("email")
              ? notifyEmail.trim()
              : undefined,
          }
        : undefined,
      paymentMethodId: paymentId,
      requestedDelivery: cart.requestedDelivery,
      lines: cart.lines,
      termsAccepted: true,
      idempotencyKey: key.current,
    });
    busy.current = false;
    setPlacing(false);
    if (r.ok) {
      /* Only a confirmed order from the backend leads to the confirmation page. */
      window.location.assign(`${BASE}/checkout/confirmation`);
      return;
    }
    setResult({ message: r.message });
  }

  const crumbs = [
    { label: "Home", href: HOME },
    { label: "Cart", href: `${BASE}/cart` },
    { label: "Checkout" },
  ];

  if (!cart)
    return (
      <div className="ds-container grid gap-6 py-6 lg:py-8">
        <Breadcrumbs items={crumbs} />
        <h1 className="text-h1">Checkout</h1>
        <div className="grid gap-6 lg:grid-cols-12">
          <Skeleton className="h-96 w-full rounded-lg lg:col-span-7" />
          <Skeleton className="h-96 w-full rounded-lg lg:col-span-5" />
        </div>
      </div>
    );

  if (cart.lines.length === 0)
    return (
      <div className="ds-container grid gap-6 py-6 lg:py-8">
        <Breadcrumbs items={crumbs} />
        <StateMessage
          icon="bag"
          title="Your cart is empty"
          titleAs="h1"
          body="Add something to your cart before checking out."
          action={
            <ButtonLink href={`${BASE}/horse-rosettes`} variant="primary">
              Continue shopping
            </ButtonLink>
          }
        />
      </div>
    );

  const itemCount = cart.lines.reduce((n, l) => n + l.quantity, 0);

  return (
    <div className="ds-container grid gap-6 py-6 lg:py-8">
      <Breadcrumbs items={crumbs} />
      <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_minmax(0,28rem)] md:items-end md:gap-10">
        <h1 className="text-h1">Checkout</h1>
        <p className="max-w-[46ch] text-body text-fg-secondary md:pb-1">
          Choose where it goes and who is invoiced, how you want it delivered,
          then review your order before you place it.
        </p>
      </div>

      {sample ? (
        <Alert tone="warning" title="Sample data for design review">
          Delivery options, prices, pickup points and the payment method are
          samples shaped like the live store. Nothing is connected yet, so no
          order can be placed.
        </Alert>
      ) : null}

      {/* Phones and tablets: the order summary folds open above the form. */}
      <details className="group rounded-lg border border-line bg-surface xl:hidden">
        <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-4 text-body-sm font-semibold [&::-webkit-details-marker]:hidden">
          <span>Order summary ({itemCount} items)</span>
          <span className="flex items-center gap-2">
            <span className="ds-numeric">
              {formatMoney(
                withShipping(
                  calculateTotals(cart, discount).totalExclVat,
                  selectedMethod,
                ),
              )}{" "}
              excl.
              VAT
            </span>
            <Icon
              name="chevron-down"
              size={18}
              className="transition-transform group-open:rotate-180"
            />
          </span>
        </summary>
        <div className="border-t border-line p-4">
          <Summary cart={cart} discount={discount} shipping={selectedMethod} />
        </div>
      </details>

      {/* The form is empty and the place-order button points at it, so pressing Enter inside the address dialog
          (a native <dialog> rendered in place) can never submit the order. */}
      <form id="co-form" onSubmit={submit} noValidate hidden />
      <div className="grid items-start gap-6 md:grid-cols-2 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)_minmax(0,0.8fr)] xl:gap-6">
        {/* Column 1: where it goes and who is invoiced. */}
        <Section id="co-address" title="Shipping & billing address">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-body-sm text-fg-secondary">
              Choose one address for shipping and one for billing.
            </p>
            <AddressDialog
              onSave={addAddress}
              trigger={(open) => (
                <Button
                  id="co-add-address"
                  variant="outline"
                  iconStart="plus"
                  onClick={() => (setAddrNotice(""), open())}
                >
                  Add new address
                </Button>
              )}
            />
          </div>
          <div aria-live="polite" className="empty:hidden">
            {addrNotice ? <Alert tone="success">{addrNotice}</Alert> : null}
          </div>
          {!account.ready ? (
            <div className="grid gap-3">
              <Skeleton className="h-36 w-full rounded-lg" />
              <Skeleton className="h-36 w-full rounded-lg" />
            </div>
          ) : addresses.length === 0 ? (
            <div className="grid justify-items-start gap-1 rounded-lg border border-dashed border-line-input p-4 text-body-sm text-fg-secondary">
              <p className="font-semibold text-fg">No saved addresses yet</p>
              <p>Add an address to use it for shipping and billing.</p>
            </div>
          ) : (
            <ul className="grid gap-3">
              {addresses.map((a, i) => {
                const who = `${a.firstName} ${a.lastName}`;
                const isShip = a.id === shipId;
                const isBill = a.id === billId;
                return (
                  <li
                    key={a.id}
                    className={cx(
                      "grid gap-3 rounded-lg border p-4 transition-colors duration-fast ease-standard",
                      isShip || isBill
                        ? "border-selected bg-selected-surface"
                        : "border-line bg-surface",
                    )}
                  >
                    <div className="grid gap-1">
                      <p className="text-body font-semibold [overflow-wrap:anywhere]">
                        {who}
                      </p>
                      <address className="grid gap-0.5 not-italic text-body-sm text-fg-secondary [overflow-wrap:anywhere]">
                        {a.organisation ? <span>{a.organisation}</span> : null}
                        <span>
                          {a.street}
                          {a.street2 ? `, ${a.street2}` : ""}
                        </span>
                        <span>
                          {a.postalCode} {a.city}
                          {a.region ? `, ${a.region}` : ""}, {a.country}
                        </span>
                        <span className="ds-numeric">Phone: {a.phone}</span>
                        {a.billingEmail ? (
                          <span>Invoice email: {a.billingEmail}</span>
                        ) : null}
                        {a.vatNumber ? (
                          <span className="ds-numeric">
                            VAT number: {a.vatNumber}
                          </span>
                        ) : null}
                      </address>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-2 border-t border-line pt-3">
                      <span
                        aria-hidden="true"
                        className="mr-1 text-body-sm text-fg-muted"
                      >
                        Use for
                      </span>
                      {/* The pair stays together: on very narrow cards it moves under "Use for" as one group. */}
                      <span className="flex items-center gap-2">
                        <UseChip
                          id={i === 0 ? "co-ship-first" : undefined}
                          name="shipping-address"
                          label="Shipping"
                          checked={isShip}
                          onChange={() => chooseShip(a.id)}
                          who={who}
                        />
                        <UseChip
                          name="billing-address"
                          label="Billing"
                          checked={isBill}
                          onChange={() => (
                            setBillId(a.id),
                            setErrors((p) => ({ ...p, address: undefined }))
                          )}
                          who={who}
                        />
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
          {errors.address ? (
            <p
              role="alert"
              className="text-body-sm font-semibold text-status-error"
            >
              {errors.address}
            </p>
          ) : null}
          {account.profile.email ? (
            <p className="text-body-sm text-fg-secondary">
              Order confirmation is sent to{" "}
              <span className="font-semibold text-fg [overflow-wrap:anywhere]">
                {account.profile.email}
              </span>
              .
            </p>
          ) : null}
        </Section>

        {/* Column 2: how it is delivered and paid. */}
        <div className="grid content-start gap-6">
          <Section id="co-delivery" title="Shipping method">
            <p className="text-body-sm text-fg-secondary">
              {shipAddr ? (
                <>
                  Delivery to{" "}
                  <span className="font-semibold text-fg">
                    {shipAddr.postalCode} {shipAddr.city}, {shipAddr.country}
                  </span>
                  . Choose another shipping address to see its options.
                </>
              ) : (
                "Choose a shipping address to see the delivery options."
              )}
            </p>
            {methods.status === "loading" ? (
              <div role="status" aria-live="polite" className="grid gap-3">
                <span className="sr-only">Loading delivery methods</span>
                <Skeleton className="h-[4.5rem] w-full rounded-md" />
                <Skeleton className="h-[4.5rem] w-full rounded-md" />
                <Skeleton className="h-[4.5rem] w-full rounded-md" />
              </div>
            ) : methods.status === "unavailable" ? (
              <Alert tone="info" title="Delivery methods aren't connected yet">
                They will be listed here, with prices, once the shop&apos;s
                shipping rates are connected. Nothing is chosen or charged until
                then.
              </Alert>
            ) : methods.status === "ready" ? (
              <fieldset
                className="m-0 grid min-w-0 gap-3 border-0 p-0"
                aria-describedby={errors.method ? "co-method-error" : undefined}
              >
                <legend className="sr-only">Delivery method</legend>
                {methods.list.map((m, i) => {
                  const on = methodId === m.id;
                  return (
                    <div
                      key={m.id}
                      className={cx(
                        "rounded-md border transition-colors duration-fast ease-standard",
                        on
                          ? "border-selected bg-selected-surface"
                          : "border-line bg-surface",
                      )}
                    >
                      <label className="flex cursor-pointer items-start gap-3 rounded-md p-4 has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-focus">
                        <input
                          id={i === 0 ? "co-method" : undefined}
                          type="radio"
                          name="delivery-method"
                          value={m.id}
                          checked={on}
                          onChange={() => chooseMethod(m)}
                          className="mt-0.5 h-5 w-5 flex-none accent-[rgb(var(--ds-color-selected))]"
                        />
                        <span className="min-w-0 flex-1">
                          <span className="block text-body-sm font-semibold">
                            {m.name}
                          </span>
                          {m.description ? (
                            <span className="block text-body-sm text-fg-secondary">
                              {m.description}
                            </span>
                          ) : null}
                          {m.estimate ? (
                            <span className="block text-body-sm text-fg-secondary">
                              {m.estimate}
                            </span>
                          ) : null}
                        </span>
                        <span className="ds-numeric whitespace-nowrap text-body-sm font-semibold">
                          {m.price ? formatMoney(m.price) : "Sample price"}
                        </span>
                      </label>
                      {on && (m.pickup || m.notify?.length) ? (
                        <div className="grid gap-4 border-t border-line px-4 pb-4 pt-4">
                          {m.pickup ? (
                            <>
                              <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
                                <Field
                                  id="co-pickup-postal"
                                  label="Find pickup points near"
                                >
                                  <TextInput
                                    id="co-pickup-postal"
                                    name="pickup-postal"
                                    inputMode="numeric"
                                    autoComplete="postal-code"
                                    value={pickupPostal}
                                    onChange={(e) =>
                                      setPickupPostal(e.target.value)
                                    }
                                    onKeyDown={(e) => {
                                      if (
                                        e.key === "Enter" &&
                                        shipCountry &&
                                        pickupPostal.trim()
                                      ) {
                                        e.preventDefault();
                                        loadPickup(
                                          m.id,
                                          shipCountry,
                                          pickupPostal.trim(),
                                        );
                                      }
                                    }}
                                  />
                                </Field>
                                <Button
                                  variant="outline"
                                  onClick={() =>
                                    shipCountry &&
                                    loadPickup(
                                      m.id,
                                      shipCountry,
                                      pickupPostal.trim(),
                                    )
                                  }
                                  disabled={
                                    !pickupPostal.trim() ||
                                    pickup.status === "loading"
                                  }
                                >
                                  Search
                                </Button>
                              </div>
                              {pickup.status === "loading" ? (
                                <div role="status" aria-live="polite">
                                  <span className="sr-only">
                                    Loading pickup points
                                  </span>
                                  <Skeleton className="h-11 w-full rounded-input" />
                                </div>
                              ) : pickup.status === "unavailable" ? (
                                <Alert tone="info">
                                  Pickup points aren&apos;t connected yet.
                                </Alert>
                              ) : pickup.status === "ready" ? (
                                <Field
                                  id="co-pickup"
                                  label="Pickup point"
                                  error={errors.pickup}
                                >
                                  <Select
                                    id="co-pickup"
                                    name="pickup-point"
                                    required
                                    value={pickupId}
                                    onChange={(e) => (
                                      setPickupId(e.target.value),
                                      setErrors((p) => ({
                                        ...p,
                                        pickup: undefined,
                                      }))
                                    )}
                                    aria-invalid={
                                      errors.pickup ? true : undefined
                                    }
                                    aria-describedby={describedBy("co-pickup", {
                                      error: errors.pickup,
                                    })}
                                  >
                                    <option value="" disabled>
                                      Choose a pickup point
                                    </option>
                                    {pickup.list.map((p) => (
                                      <option key={p.id} value={p.id}>
                                        {p.name}, {p.address}
                                      </option>
                                    ))}
                                  </Select>
                                </Field>
                              ) : null}
                            </>
                          ) : null}
                          {m.notify?.length ? (
                            <div className="grid gap-3">
                              <p className="text-body-sm text-fg-secondary">
                                We let you know when the parcel is ready to
                                collect.
                              </p>
                              <div className="grid gap-4">
                                {m.notify.includes("sms") ? (
                                  <Field
                                    id="co-sms"
                                    label="Mobile for SMS"
                                    error={errors.sms}
                                  >
                                    <TextInput
                                      id="co-sms"
                                      name="notify-sms"
                                      type="tel"
                                      inputMode="tel"
                                      autoComplete="tel"
                                      required
                                      value={sms}
                                      onChange={(e) => setSms(e.target.value)}
                                      aria-invalid={
                                        errors.sms ? true : undefined
                                      }
                                      aria-describedby={describedBy("co-sms", {
                                        error: errors.sms,
                                      })}
                                    />
                                  </Field>
                                ) : null}
                                {m.notify.includes("email") ? (
                                  <Field
                                    id="co-notify-email"
                                    label="Email for updates"
                                    error={errors.notifyEmail}
                                  >
                                    <TextInput
                                      id="co-notify-email"
                                      name="notify-email"
                                      type="email"
                                      inputMode="email"
                                      autoComplete="email"
                                      autoCapitalize="none"
                                      spellCheck={false}
                                      required
                                      value={notifyEmail}
                                      onChange={(e) =>
                                        setNotifyEmail(e.target.value)
                                      }
                                      aria-invalid={
                                        errors.notifyEmail ? true : undefined
                                      }
                                      aria-describedby={describedBy(
                                        "co-notify-email",
                                        { error: errors.notifyEmail },
                                      )}
                                    />
                                  </Field>
                                ) : null}
                              </div>
                            </div>
                          ) : null}
                        </div>
                      ) : null}
                    </div>
                  );
                })}
                {errors.method ? (
                  <p
                    id="co-method-error"
                    role="alert"
                    className="text-body-sm font-semibold text-status-error"
                  >
                    {errors.method}
                  </p>
                ) : null}
              </fieldset>
            ) : null}
            <div className="rounded-md bg-surface-alt p-3 text-body-sm leading-relaxed text-fg-secondary">
              {cart.requestedDelivery ? (
                <p>
                  <span className="font-semibold text-fg">
                    Requested delivery: {longDate(cart.requestedDelivery)}.
                  </span>{" "}
                  It is a request, not a confirmed delivery date.{" "}
                  <Link
                    href={`${BASE}/cart`}
                    className="font-semibold text-fg-link"
                  >
                    Change in cart
                  </Link>
                </p>
              ) : (
                <p>
                  No delivery date requested. You can add one in your cart. A
                  requested date is not a confirmed delivery date.{" "}
                  <Link
                    href={`${BASE}/cart`}
                    className="font-semibold text-fg-link"
                  >
                    Go to cart
                  </Link>
                </p>
              )}
            </div>
          </Section>

          <Section id="co-payment" title="Payment method">
            {payments.status === "loading" ? (
              <Skeleton className="h-16 w-full rounded-md" />
            ) : payments.status === "unavailable" ? (
              <Alert tone="info" title="Payment methods aren't connected yet">
                Payment is handled by the payment provider&apos;s own secure
                flow. No card details are collected on this page, and nothing is
                charged.
              </Alert>
            ) : (
              <fieldset className="m-0 grid min-w-0 gap-3 border-0 p-0">
                <legend className="sr-only">Payment method</legend>
                {payments.list.map((m, i) => (
                  <Radio
                    key={m.id}
                    id={i === 0 ? "co-payment-first" : undefined}
                    name="payment-method"
                    value={m.id}
                    checked={paymentId === m.id}
                    onChange={() => (
                      setPaymentId(m.id),
                      setErrors((p) => ({ ...p, payment: undefined }))
                    )}
                    label={m.name}
                    description={m.description}
                  />
                ))}
                {errors.payment ? (
                  <p
                    role="alert"
                    className="text-body-sm font-semibold text-status-error"
                  >
                    {errors.payment}
                  </p>
                ) : null}
              </fieldset>
            )}
          </Section>
        </div>

        {/* Column 3: the order and the place-order action. */}
        <div className="grid content-start gap-4 md:col-span-2 xl:sticky xl:top-28 xl:col-span-1">
          <aside aria-label="Order summary" className="hidden xl:block">
            <Panel variant="filled" className="grid gap-4 !p-card-sm">
              <div className="flex items-center justify-between gap-3 border-b border-line pb-3">
                <h2 className="text-h5">Summary</h2>
                <Link
                  href={`${BASE}/cart`}
                  className="text-body-sm font-semibold text-fg-link"
                >
                  Edit cart
                </Link>
              </div>
              <Summary
                cart={cart}
                discount={discount}
                shipping={selectedMethod}
              />
            </Panel>
          </aside>
          <div className="grid gap-2">
            <Checkbox
              id="co-terms"
              name="terms"
              checked={terms}
              onChange={(e) => (
                setTerms(e.target.checked),
                e.target.checked &&
                  setErrors((p) => ({ ...p, terms: undefined }))
              )}
              aria-invalid={errors.terms ? true : undefined}
              aria-describedby={errors.terms ? "co-terms-error" : undefined}
              label={
                <>
                  I have read and agree to the{" "}
                  <Link
                    href={`${BASE}/terms-of-purchase`}
                    target="_blank"
                    rel="noopener"
                    className="font-semibold text-fg-link"
                  >
                    terms and conditions
                    <span className="sr-only"> (opens in a new tab)</span>
                  </Link>{" "}
                  and the{" "}
                  <Link
                    href={`${BASE}/privacy-policy`}
                    target="_blank"
                    rel="noopener"
                    className="font-semibold text-fg-link"
                  >
                    privacy policy
                    <span className="sr-only"> (opens in a new tab)</span>
                  </Link>
                  .
                </>
              }
            />
            {errors.terms ? (
              <p
                id="co-terms-error"
                role="alert"
                className="pl-8 text-body-sm font-semibold text-status-error"
              >
                {errors.terms}
              </p>
            ) : null}
          </div>
          {result ? (
            <Alert tone="error" title="Your order was not placed">
              {result.message} Your details are still here.
            </Alert>
          ) : null}
          <Button
            type="submit"
            form="co-form"
            variant="accent"
            size="lg"
            block
            loading={placing}
          >
            {placing ? "Placing order…" : "Place order"}
          </Button>
          <ButtonLink
            href={`${BASE}/cart`}
            variant="text"
            iconStart="chevron-left"
            className="justify-self-center"
          >
            Back to cart
          </ButtonLink>
        </div>
      </div>
    </div>
  );
}
