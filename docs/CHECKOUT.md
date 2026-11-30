# Checkout

Route: `/checkout` (single page) and `/checkout/confirmation`. Both are `noindex`. Code: `src/concepts/concept-b/checkout/`, `src/lib/checkout/`.

## What is real and what is not

Nothing in checkout is connected to a backend. Every backend call goes through `checkoutAdapter` (`src/lib/checkout/adapter.ts`):

| Call | Prototype behaviour |
|---|---|
| `listShippingMethods(country, postalCode)` | `not_connected`. The page says delivery methods are not connected. |
| `listPaymentMethods()` | `not_connected`. The page says payment methods are not connected. |
| `placeOrder(input)` | Always fails with `not_connected`. No order is created, nothing is charged, nothing is sent. |

For layout review only, `?preview=methods` returns sample delivery and payment methods, shown with a warning banner. `/checkout/confirmation?preview=1` shows a labelled sample confirmation. Neither is real data, and ordering still fails.

## Decisions

- Single page with five sections: customer, shipping address (with billing toggle and optional VAT number), delivery method, payment, review and place order. Desktop: form 7/12, sticky summary 5/12. Below 1024px: collapsible summary above the form.
- Global header and footer are kept (project convention). Breadcrumb gives the way back to the cart.
- The cart is read through `cartAdapter.getCart()`. The prototype now remembers the cart as the customer left it (quantities, removals, logo/motif and print colour, discount) in `sessionStorage` (`prototypeStore.ts`), so checkout shows the same configured lines.
- Totals shown: subtotal, discount, shipping and VAT as "Pending", total excluding VAT. No VAT, shipping or SEK amounts are computed in the frontend.
- Raw card details are never collected. Payment must use the provider's hosted fields or redirect.
- Duplicate submissions are blocked (ref guard) and each submission carries an idempotency key.

## Backend dependencies

1. Guest checkout or sign-in rules, and linked organisations (which account the order is placed for, billing address, VAT number).
2. Shipping methods and prices for a destination and cart (country, postal code, line items).
3. VAT, shipping and discount totals from the backend as the source of truth.
4. Payment methods for the customer and cart, and the provider's hosted fields or redirect with a server-verified callback (pending, authentication required, declined, cancelled).
5. Order creation with the idempotency key, returning order number and payment status. The confirmation page must only render a backend order.
6. Requested delivery date: the cart keeps it, checkout displays it and sends it in `PlaceOrderInput.requestedDelivery`. Lead-time validation needs an API.
7. Artwork references: uploaded logos need a stored asset id (`AppliedLogo.assetId` is empty for uploads in the prototype).
8. Server-side cart: required so cart changes in another session, price changes and unavailable items can be detected.

## Not implemented

Saved addresses, organisation selector, invoice payment, express checkout. Each needs backend support first.
