"use client";

import { useEffect, useState } from "react";
import { Alert, Breadcrumbs, ButtonLink, Icon, Panel, StateMessage } from "@/design-system";
import type { Order, OrderStatus } from "@/lib/checkout/types";
import { BASE, HOME } from "../base";

const STATUS: Record<OrderStatus, { title: string; body: string; tone: "success" | "warning" | "error" }> = {
  confirmed: { title: "Thank you for your order", body: "We have received your order and sent a confirmation to your email address.", tone: "success" },
  "payment-pending": { title: "Your order is waiting for payment confirmation", body: "We will email you as soon as the payment is confirmed. You do not need to pay again.", tone: "warning" },
  "payment-failed": { title: "Your payment was not completed", body: "Your order has not been placed and you have not been charged. Your cart is still saved, so you can try again.", tone: "error" },
};

/**
 * Order confirmation. It shows an order only when the backend has returned one; there is no frontend-made order. Without one
 * (as in this prototype, where ordering is not connected) it says so. `?preview=1` renders a clearly labelled SAMPLE order so the
 * layout can be reviewed.
 */
export function ConfirmationView() {
  const [order, setOrder] = useState<Order | null>(null);
  const [preview, setPreview] = useState(false);

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("preview") !== "1") return;
    setPreview(true);
    setOrder({ number: "SAMPLE-0000", status: "confirmed", email: "name@example.com", lines: [], totalExclVat: { amount: 0, currency: "SEK" } });
  }, []);

  const crumbs = [{ label: "Home", href: HOME }, { label: "Checkout", href: `${BASE}/checkout` }, { label: "Order confirmation" }];

  if (!order)
    return (
      <div className="ds-container grid gap-6 py-6 lg:py-8">
        <Breadcrumbs items={crumbs} />
        <StateMessage
          icon="info"
          title="There is no order to show"
          titleAs="h1"
          body="No order has been placed in this session. Ordering is not connected in this prototype."
          action={
            <ButtonLink href={`${BASE}/cart`} variant="primary">
              Back to cart
            </ButtonLink>
          }
        />
      </div>
    );

  const s = STATUS[order.status];
  return (
    <div className="ds-container grid gap-6 py-6 lg:py-8">
      <Breadcrumbs items={crumbs} />
      {preview ? (
        <Alert tone="warning" title="Layout preview">
          This is a sample confirmation for layout review. It is not a real order.
        </Alert>
      ) : null}
      <Panel className="grid max-w-[44rem] gap-5 sm:p-card-lg">
        <span aria-hidden="true" className="grid h-12 w-12 place-items-center rounded-full bg-status-success-surface text-status-success">
          <Icon name="check-circle" size={26} />
        </span>
        <div>
          <h1 className="text-h2">{s.title}</h1>
          <p className="mt-2 text-body text-fg-secondary">{s.body}</p>
        </div>
        <dl className="grid gap-3 border-t border-line pt-5 text-body-sm sm:grid-cols-2">
          <div>
            <dt className="text-fg-secondary">Order number</dt>
            <dd className="ds-numeric font-semibold">{order.number}</dd>
          </div>
          <div>
            <dt className="text-fg-secondary">Confirmation sent to</dt>
            <dd className="font-semibold [overflow-wrap:anywhere]">{order.email}</dd>
          </div>
        </dl>
        <div>
          <ButtonLink href={`${BASE}/horse-rosettes`} variant="primary">
            Continue shopping
          </ButtonLink>
        </div>
      </Panel>
    </div>
  );
}
