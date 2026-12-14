# My account

Routes (all `noindex`, shared frame in `src/app/(site)/account/(area)/layout.tsx`), in the order of the client's current site: `/account` (Dashboard), `/account/information`, `/account/addresses` (Address book), `/account/orders` (My orders), `/account/wishlist`, `/account/reviews`, `/account/designs` (My designs), `/account/saved-designs` (My saved designs), `/account/subscription` (Subscription), `/account/logos` (My logo), `/account/manage-subaccounts`, `/account/find-subaccounts`, `/account/order-history` (Order history). Sign-in, registration and the account chooser keep their own pages outside the frame.

Code: `src/concepts/concept-b/account/` (shell, dashboard, views), `src/lib/account/` (`store.ts`, `adapter.ts`, `sample.ts`).

## Sample data

The prototype opens with a filled account so every tab can be reviewed: a sample customer (Lena Nilsson) with three addresses and four logos (`store.ts`), and generated orders, designs, saved designs, wishlist items and reviews (`sample.ts`, fixed seed, dates counted back from today). Everything lives in the browser tab; nothing is sent anywhere.

## Capability matrix

| Section | Status in the prototype | Where the data comes from |
|---|---|---|
| Account information | Works in this browser tab. Password change validates, then says it isn't connected. | `store.ts` (sessionStorage) |
| Address book | Add and edit in a dialog (two street lines, state/province, company, phone, billing email, VAT number, default billing and shipping), delete with confirmation, set as default. | `store.ts` |
| Subscription | One "General subscription" choice, kept apart from order emails. | `store.ts` |
| My logo | Library with colour codes, plus upload with parent account, description, keep or convert colours, and the Convert image colour dialog (remove background, remove white, colour count, map colours). Uploaded logos last for the page session only. | `store.ts`, `lib/logo/imageOps.ts` |
| My orders | Web shop orders: table with search, period filter (last 7 days … last year), rows per page, order details dialog, and Order again (adds the products to the cart). | `accountAdapter.listOrders` |
| Order history | Every order on the account, including orders taken by phone or email. Same table, view only. | `accountAdapter.listOrderHistory` |
| My designs | Finished designs as a paged grid. | `accountAdapter.listDesigns` |
| My saved designs | Designs saved in the designer to finish later, with search by name. | `accountAdapter.listSavedDesigns` |
| My wishlist | Saved products with picture and price. | `accountAdapter.listWishlist` |
| Reviews | Table of product, rating, text and date, with status (Approved / Pending) and paging. | `accountAdapter.listReviews` |
| Manage subaccounts | People who order for a company or association account: role, address role, active switch, edit, remove. | `store.ts` |
| Find subaccounts | Invite an existing customer by email, or create a subaccount with name, email, Is active, password, custom role and address role. Passwords are checked, never stored. | `store.ts` |

## Navigation decisions

- **The tabs follow the client's current site** (decided with the client, December 2026): Order history and My saved designs are their own pages again.
- **My orders vs Order history** is an assumption to confirm: My orders shows web shop orders (which can be ordered again); Order history shows every order on the customer account, including orders taken by phone or email.
- **Subaccount roles are placeholders** to confirm: Role (Buyer, Designer, Viewer) and Address role (all addresses, shipping only, own addresses) stand in for the backend's lists.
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

Invoices, tracking, review editing, opening a design in the designer, logo rename and replace. Each needs its backend first.
