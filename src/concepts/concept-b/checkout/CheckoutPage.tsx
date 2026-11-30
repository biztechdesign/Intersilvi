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
import { printColourName } from "@/lib/cart/motifs";
import { calculateTotals, lineTotal } from "@/lib/cart/totals";
import type { Cart, DiscountState } from "@/lib/cart/types";
import { checkoutAdapter } from "@/lib/checkout/adapter";
import type {
  Address,
  PaymentMethod,
  ShippingMethod,
} from "@/lib/checkout/types";
import { AUTH_ROUTES } from "@/lib/auth/config";
import { countries, DEFAULT_COUNTRY } from "@/lib/auth/registration";
import { emailError } from "@/lib/auth/validate";
import { formatMoney } from "@/lib/format";
import { BASE, HOME } from "../base";
import { DiscountCode } from "../cart/CartSidebar";

type AddrErrors = Partial<Record<keyof Address, string>>;
const EMPTY_ADDRESS: Address = {
  firstName: "",
  lastName: "",
  organisation: "",
  phone: "",
  street: "",
  postalCode: "",
  city: "",
  country: DEFAULT_COUNTRY,
  region: "",
};

const addressErrors = (a: Address): AddrErrors => ({
  firstName: a.firstName.trim() ? undefined : "Enter the first name.",
  lastName: a.lastName.trim() ? undefined : "Enter the last name.",
  phone: !a.phone.trim()
    ? "Enter a phone number."
    : !/^[+()\d\s-]{6,}$/.test(a.phone.trim())
      ? "Enter a phone number like +46 479 100 70."
      : undefined,
  street: a.street.trim() ? undefined : "Enter the street address.",
  postalCode: a.postalCode.trim() ? undefined : "Enter the postal code.",
  city: a.city.trim() ? undefined : "Enter the city.",
  country: a.country ? undefined : "Choose the country.",
});

const firstKey = (e: AddrErrors) =>
  (Object.keys(e) as (keyof Address)[]).find((k) => e[k]);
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

function AddressFields({
  prefix,
  value,
  errors,
  onChange,
  onBlur,
}: {
  prefix: string;
  value: Address;
  errors: AddrErrors;
  onChange: (k: keyof Address, v: string) => void;
  onBlur: (k: keyof Address) => void;
}) {
  const f = (
    k: keyof Address,
    label: string,
    extra: { optional?: boolean; attrs?: Record<string, unknown> } = {},
  ) => {
    const id = `${prefix}-${k}`;
    return (
      <Field id={id} label={label} optional={extra.optional} error={errors[k]}>
        <TextInput
          id={id}
          name={id}
          required={!extra.optional}
          value={value[k]}
          onChange={(e) => onChange(k, e.target.value)}
          onBlur={() => onBlur(k)}
          aria-invalid={errors[k] ? true : undefined}
          aria-describedby={describedBy(id, { error: errors[k] })}
          {...extra.attrs}
        />
      </Field>
    );
  };
  return (
    <div className="grid gap-5">
      <div className="grid gap-5 sm:grid-cols-2">
        {f("firstName", "First name", {
          attrs: { autoComplete: "given-name" },
        })}
        {f("lastName", "Last name", { attrs: { autoComplete: "family-name" } })}
      </div>
      {f("organisation", "Company or association", {
        optional: true,
        attrs: { autoComplete: "organization" },
      })}
      {f("phone", "Phone", {
        attrs: {
          type: "tel",
          inputMode: "tel",
          autoComplete: "tel",
          placeholder: "+46 70 123 45 67",
        },
      })}
      {f("street", "Street address", {
        attrs: { autoComplete: "street-address" },
      })}
      <div className="grid gap-5 sm:grid-cols-2">
        {f("postalCode", "Postal code", {
          attrs: { autoComplete: "postal-code" },
        })}
        {f("city", "City", { attrs: { autoComplete: "address-level2" } })}
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field id={`${prefix}-country`} label="Country" error={errors.country}>
          <Select
            id={`${prefix}-country`}
            name={`${prefix}-country`}
            autoComplete="country-name"
            required
            value={value.country}
            onChange={(e) => onChange("country", e.target.value)}
          >
            {countries.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </Select>
        </Field>
        {f("region", "State / province", {
          optional: true,
          attrs: { autoComplete: "address-level1" },
        })}
      </div>
    </div>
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
                    ? `Logo: ${l.logo.label} · ${printColourName(l.logo.colour)}`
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
            v: formatMoney(totals.totalExclVat),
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
  const [email, setEmail] = useState("");
  const [ship, setShip] = useState<Address>(EMPTY_ADDRESS);
  const [bill, setBill] = useState<Address>(EMPTY_ADDRESS);
  const [sameBilling, setSameBilling] = useState(true);
  const [vat, setVat] = useState("");
  const [errors, setErrors] = useState<{
    email?: string;
    ship: AddrErrors;
    bill: AddrErrors;
    method?: string;
    payment?: string;
    terms?: string;
  }>({ ship: {}, bill: {} });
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
  const [sample, setSample] = useState(false);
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
    setSample(
      new URLSearchParams(window.location.search).get("preview") === "methods",
    );
    checkoutAdapter
      .listPaymentMethods()
      .then((r) =>
        setPayments(
          r.ok
            ? { status: "ready", list: r.value }
            : { status: "unavailable", list: [] },
        ),
      );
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

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy.current || !cart) return;
    const next = {
      email: emailError(email),
      ship: addressErrors(ship),
      bill: sameBilling ? {} : addressErrors(bill),
      method:
        methods.status === "ready" && !methodId
          ? "Choose a delivery method."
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
    const s = firstKey(next.ship);
    const b = firstKey(next.bill);
    const firstId = next.email
      ? "co-email"
      : s
        ? `ship-${s}`
        : b
          ? `bill-${b}`
          : next.method
            ? "co-method"
            : next.payment
              ? "co-payment-first"
              : next.terms
                ? "co-terms"
                : null;
    if (firstId) return document.getElementById(firstId)?.focus();
    busy.current = true;
    setPlacing(true);
    const r = await checkoutAdapter.placeOrder({
      email: email.trim(),
      shipping: ship,
      billing: sameBilling ? "same" : bill,
      vatNumber: vat.trim() || undefined,
      shippingMethodId: methodId,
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
        <Skeleton className="h-12 w-72" />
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
          Enter your details, choose how you want it delivered and review your
          order before you place it.
        </p>
      </div>

      {sample ? (
        <Alert tone="warning" title="Layout preview">
          The delivery and payment options below are samples for layout review.
          They are not real rates or payment methods, and no order can be
          placed.
        </Alert>
      ) : null}

      {/* Phones and tablets: the order summary folds open above the form. */}
      <details className="group rounded-lg border border-line bg-surface xl:hidden">
        <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-4 text-body-sm font-semibold [&::-webkit-details-marker]:hidden">
          <span>Order summary ({itemCount} items)</span>
          <span className="flex items-center gap-2">
            <span className="ds-numeric">
              {formatMoney(calculateTotals(cart, discount).totalExclVat)} excl.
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

      <form
        onSubmit={submit}
        noValidate
        className="grid items-start gap-6 md:grid-cols-2 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)_minmax(0,0.8fr)] xl:gap-6"
      >
        {/* Column 1: who and where. */}
        <Section
          id="co-address"
          title="Shipping & billing address"
          aside={
            <Link
              href={`${BASE}${AUTH_ROUTES.login}`}
              className="font-semibold text-fg-link"
            >
              Sign in
            </Link>
          }
        >
          <Field
            id="co-email"
            label="Email address"
            error={errors.email}
            help="We send your order confirmation here."
          >
            <TextInput
              id="co-email"
              name="email"
              type="email"
              inputMode="email"
              autoComplete="email"
              autoCapitalize="none"
              spellCheck={false}
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onBlur={() =>
                errors.email &&
                setErrors((p) => ({ ...p, email: emailError(email) }))
              }
              aria-invalid={errors.email ? true : undefined}
              aria-describedby={describedBy("co-email", {
                error: errors.email,
                help: "We send your order confirmation here.",
              })}
            />
          </Field>
          <AddressFields
            prefix="ship"
            value={ship}
            errors={errors.ship}
            onChange={(k, v) => setShip((p) => ({ ...p, [k]: v }))}
            onBlur={(k) =>
              errors.ship[k] &&
              setErrors((p) => ({
                ...p,
                ship: { ...p.ship, [k]: addressErrors(ship)[k] },
              }))
            }
          />
          <div className="grid gap-5 border-t border-line pt-5">
            <Checkbox
              id="co-same"
              name="same-billing"
              checked={sameBilling}
              onChange={(e) => setSameBilling(e.target.checked)}
              label="Billing address is the same as shipping address"
            />
            {!sameBilling ? (
              <div className="grid gap-5">
                <h3 className="text-h5">Billing address</h3>
                <AddressFields
                  prefix="bill"
                  value={bill}
                  errors={errors.bill}
                  onChange={(k, v) => setBill((p) => ({ ...p, [k]: v }))}
                  onBlur={(k) =>
                    errors.bill[k] &&
                    setErrors((p) => ({
                      ...p,
                      bill: { ...p.bill, [k]: addressErrors(bill)[k] },
                    }))
                  }
                />
              </div>
            ) : null}
            <Field id="co-vat" label="VAT number" optional>
              <TextInput
                id="co-vat"
                name="vat"
                autoComplete="off"
                autoCapitalize="characters"
                value={vat}
                onChange={(e) => setVat(e.target.value)}
              />
            </Field>
          </div>
        </Section>

        {/* Column 2: how it is delivered and paid. */}
        <div className="grid content-start gap-6">
          <Section id="co-delivery" title="Shipping method">
            <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
              <p className="text-body-sm text-fg-secondary">
                Delivery to{" "}
                <span className="font-semibold text-fg">
                  {ship.postalCode.trim() || "your postal code"}
                </span>
                , {ship.country}. Enter the postal code in the address, then get
                the options.
              </p>
              <Button
                variant="outline"
                onClick={() => loadShipping(ship.country, ship.postalCode)}
                disabled={
                  !ship.postalCode.trim() || methods.status === "loading"
                }
                loading={methods.status === "loading"}
              >
                Get options
              </Button>
            </div>
            {methods.status === "loading" ? (
              <div role="status" aria-live="polite" className="grid gap-3">
                <span className="sr-only">Loading delivery methods</span>
                <Skeleton className="h-16 w-full rounded-md" />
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
                {methods.list.map((m, i) => (
                  <label
                    key={m.id}
                    className={cx(
                      "flex cursor-pointer items-start gap-3 rounded-md border p-4 has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-focus",
                      methodId === m.id
                        ? "border-selected bg-selected-surface"
                        : "border-line",
                    )}
                  >
                    <input
                      id={i === 0 ? "co-method" : undefined}
                      type="radio"
                      name="delivery-method"
                      value={m.id}
                      checked={methodId === m.id}
                      onChange={() => (
                        setMethodId(m.id),
                        setErrors((p) => ({ ...p, method: undefined }))
                      )}
                      className="mt-1 h-5 w-5 flex-none accent-[rgb(var(--ds-color-selected))]"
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
                    <span className="ds-numeric text-body-sm font-semibold">
                      {m.price ? formatMoney(m.price) : "Sample price"}
                    </span>
                  </label>
                ))}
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
            <details className="group border-t border-line pt-4">
              <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between text-body font-semibold [&::-webkit-details-marker]:hidden">
                Apply discount code
                <Icon
                  name="chevron-down"
                  size={18}
                  className="transition-transform group-open:rotate-180"
                />
              </summary>
              <div className="pt-2">
                <DiscountCode
                  nested
                  discount={discount}
                  onApplied={setDiscount}
                  onRemoved={() => setDiscount(null)}
                />
              </div>
            </details>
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
      </form>
    </div>
  );
}
