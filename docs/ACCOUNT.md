# My account

Routes (all `noindex`, shared frame in `src/app/(site)/account/(area)/layout.tsx`): `/account`, `/account/information`, `/account/addresses`, `/account/orders`, `/account/wishlist`, `/account/reviews`, `/account/designs`, `/account/subscription`, `/account/logos`. Sign-in, registration and the account chooser keep their own pages outside the frame.

Code: `src/concepts/concept-b/account/` (shell, dashboard, views), `src/lib/account/` (`store.ts`, `adapter.ts`).

## Capability matrix

| Section | Status in the prototype | Where the data comes from |
|---|---|---|
| Account information | Works in this browser tab. Password change validates, then says it isn't connected. | `store.ts` (sessionStorage) |
| Address book | Add, edit, delete (with confirmation), separate default shipping and billing. | `store.ts` |
| Email preferences | One marketing choice, kept apart from order emails. | `store.ts` |
| My logos | Library plus upload form (parent account, colour handling, description, file). Logos last for the page session only. | `store.ts`, `uploadRules` and `printColours` from `lib/cart/motifs.ts`, accounts from `authAdapter.listAccounts` |
| My orders | Real list and filters, genuinely empty: ordering is not connected. | `accountAdapter.listOrders` |
| My designs | List and filters (All, Saved drafts, Completed), empty: the designer is a separate app. | `accountAdapter.listDesigns` |
| My wishlist | List, empty: the heart on cards is not persisted. | `accountAdapter.listWishlist` |
| Reviews | List, empty: no review feature exists. | `accountAdapter.listReviews` |

## Navigation decisions

- **Order history is part of My orders** (Active and Completed filters), because both are the same order list. If the backend has a separate history workflow, add it back as its own route.
- **My saved designs is part of My designs** (the Saved drafts filter).
- **Subscription is Email preferences.** It controls news and inspiration emails only. No recurring-payment product is assumed.
- **My logo is My logos.**
- Sign out is a link to the sign-in page. There is no session to end in the prototype.
- Phones and tablets get a menu button that names the current section; from 1024px there is a sidebar.

## Backend dependencies

1. Customer session and an authentication guard for every account route (none exists, the pages are open).
2. Customer profile API: read and update name; email change with verification; password change with the current password.
3. Address book API with default billing and shipping, and rules for deleting an address that is in use.
4. Orders: list, detail (with logo, motif and print colour per line), status, invoice, tracking, reorder.
5. Designs API shared with the designer, including drafts.
6. Wishlist and reviews APIs.
7. Email preference API with consent records.
8. Logo library API: one library shared with the cart's My logos tab, account scoping (personal, company, association), upload with the real format and size rules, processing status.
9. Linked-account context ("Ordering as …"). The chooser exists in the prototype but no active account is carried into My account yet.

## Not implemented

Order detail pages, invoices, tracking, reorder, review editing, design actions, logo rename and replace. Each needs its backend first.
