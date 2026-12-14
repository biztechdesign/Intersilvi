# About us: content map and open dependencies

Route: `/about-us` (src/app/(site)/about-us/page.tsx). Copy and image keys: src/content/about.ts.

## Source of facts
Only the live About page (intersilvi.com/about-us, read 2026-11-30): founded 1982 as a Labrador kennel; rosettes sewn for puppy buyers, then dog clubs, then overtook the kennel; renamed Inter Silvi AB in 1992; company, production and showroom in Osby, northern Skåne; quality and reliability paragraphs.

### Placeholder awaiting client confirmation
- Story timeline, "2010: Design your own, online": the launch of Inter Silvi's own online rosette designer for public users (built in-house, no partner). The year 2010 and both sentences are placeholders requested on 2026-12-14; replace them with the client's confirmed date and details.

## Homepage vs About us
| Topic | Homepage | About us |
|---|---|---|
| Osby, since 1992 | "Our story" band | Expanded: 1982 origin, kennel, puppy buyers, dog clubs, 1992 rename, today |
| Craftsmanship | "Designed by you. Handmade by us." (client wording, unconfirmed as a claim) | Not repeated; replaced by Quality and Reliability in the company's own words |
| Delivery, trust badges, newsletter, contact, categories, colours, configurator | Present | Not repeated (trust strip and footer are shared by the layout) |
| Free shipping offer, design help by phone/email | Footer help card | Not repeated |

## Sections kept / left out
- Kept: editorial hero, story, how we work (quality and reliability), closing contact.
- Left out for lack of approved material: inside the workshop (production stages), the people behind the rosettes, working with customers (a documented process).

## Missing content and assets
- Workshop and production photographs (ribbon preparation, pleating, assembly, finishing). Needed to build an "Inside our workshop" section.
- Any approved information about the team or workshop culture.
- Confirmation of the handmade and "over 30 years" wording used on the homepage.
- Whether a dedicated Contact page exists; "Contact us" currently opens an email to info@intersilvi.se.
- Vector or high-resolution versions of the two photographs (the rosette is a 403x1200 PNG hosted on designer.intersilvi.com; the dog is 701x820).

## Notes
- Typeface: the approved design system (Manrope everywhere; the page title uses the standard `text-h1`), not DM Serif Display / DM Sans.
- Review mode: while REVIEW_MODE is on (src/lib/reviewMode.ts) links to this page do nothing. Add "/about-us" to BUILT_PATHS to open it from the footer and header.
