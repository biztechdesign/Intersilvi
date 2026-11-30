# Contact us page

Route: `/contact-us`. Code: src/app/(site)/contact-us/page.tsx, src/concepts/concept-b/contact/, src/lib/contact/.

## What it does
One selector (General enquiry / Ribbon colour samples), the matching form, and direct contact details. `?type=samples` opens the sample form directly. Both forms stay mounted, so typed values survive switching.

## Submission: no backend exists yet
The audit found no contact or sample-request API anywhere in the project, and the site's "Contact" links only jump to a footer anchor. Nothing was invented.

- **With an endpoint**: set `NEXT_PUBLIC_CONTACT_ENDPOINT`. The form POSTs `{ type: "general" | "samples", subject, fields: { [key]: string } }`. Only a 2xx answer shows the success state. Any other status shows the response's `message` (if it is a string) or a generic message; a network failure shows its own message. Values are always kept. A double click sends one request.
- **Without an endpoint (today)**: the form builds an email to info@intersilvi.se and opens the customer's mail app. The page shows an information notice, never a success message, because nothing has been delivered until the customer sends the email.

Field keys sent: general: name, email, phone, orderNumber, message. Samples: firstName, lastName, email, organisation, street, postalCode, city, country, message.

## Business rules still to confirm
- Whether sample requests are supported, and where they go (a sample order, or a request for review).
- Sample claims from the client's screenshot (current polyester colours, free of charge, which countries are served, quantity) are deliberately NOT shown.
- Which countries samples can be sent to (the country list is the site's market list).
- Which fields the backend requires, an order-number field, an attachment, a subject list and any message length limit. None is added until confirmed.
- Response time: the success text makes no promise.
- Whether a dedicated Contact page address other than `/contact-us` is already in use.

## Notes
- Typefaces and colours follow the approved design system (Manrope everywhere; the page title uses the standard `text-h1`), not DM Serif Display / DM Sans.
- The hero has no small-caps label above the H1: the design system reserves that for homepage section headings; the breadcrumb gives the context.
- Review mode: links to /contact-us do nothing until "/contact-us" is added to BUILT_PATHS (src/lib/reviewMode.ts). The footer column link "Contact us" now points here; the header "Contact" link and the footer help card button (mailto) are unchanged.
