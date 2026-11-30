# Registration flows

Three flows replace the old single-page form. They are built from the client's registration screenshots (2026-11) for content and steps, and from the design system for everything visual.

| Route | Screen |
|---|---|
| `/account/register` | Choose an account type: company, association or personal / kennel |
| `/account/register/company` | Find company → company details → contact person → company address → review → done |
| `/account/register/association` | Same steps as company, with association copy |
| `/account/register/personal` | Account details → contact person → address → review → done |

The current step is kept in the URL (`?step=find`, `?step=details` …), so the browser's back button moves between steps. A fresh visit always starts at the first step, because the typed details live only in the page.

## Where things live

| Concern | File |
|---|---|
| Steps, copy and fields for each type (data only) | `src/lib/auth/registration.ts` |
| Backend contract (simulated in the prototype) | `src/lib/auth/adapter.ts` |
| Flow state, validation, review and submit | `src/concepts/concept-b/registration/RegistrationFlow.tsx` |
| Find step: search, found, not found, request access | `src/concepts/concept-b/registration/FindOrganisation.tsx` |
| Shared presentation (icon well, panel heading, notes, help cards) | `src/concepts/concept-b/registration/parts.tsx` |
| Pages | `src/app/(site)/account/register/page.tsx`, `src/app/(site)/account/register/[type]/page.tsx` |

To add a field or a step, change the type's entry in `registration.ts`; the components follow.

## Design-system components used

- `StepIndicator` gained `orientation="vertical"` with a detail line and an action per step, for the desktop sidebar. Phones and tablets show a compact "Step 2 of 6" line with a progress bar instead.
- `ConfigurationSummary` gained `onEdit`, `icon` and `titleAs` for the review step.
- `OptionCardGroup` can be controlled (`value`, `onChange`).
- Also used unchanged: `Breadcrumbs`, `Panel`, `Field`, `TextInput`, `Select`, `Checkbox`, `Button`, `ButtonLink`, `Alert`, `Icon`.
- New icon names: `groups`, `headset`, `document`, `lightbulb`, `shield`.

## Where the build differs from the screenshots, and why

- **Typography:** page titles use the design system's sans H1, not a serif. The serif is limited to one editorial heading per page and never used in functional UI.
- **Buttons:** "Continue", "Create account" and the chooser buttons are primary (navy), as on the sign-in page. Brand yellow is reserved for one commercial action per view.
- **Email address:** the details step asks for an email address. The screenshots have none, but the account signs in with one and the register contract requires it.
- **Terms:** the terms and privacy consent is on the review step for every type. The screenshots show it for personal accounts only.
- **Done:** the stepper's final "Done" is a confirmation screen rather than a step, with every step marked complete.
- **Request access:** the screenshots stop at the "Request access" button. The build asks for name, email and phone, sends the request, and shows a confirmation.
- **Trust row:** the chooser page doesn't repeat the trust badges, because the site layout already shows them above the footer on every page.

## Backend dependencies

These are needed before the flows can go live. The prototype simulates each one in `adapter.ts`.

1. **Find organisation**: `findOrganisation(type, name)` returns one match (name, location, customer since, number of users) or none. The matching rules (exact or fuzzy name, organisation number, several matches) are the backend's decision. The UI currently shows one match only.
2. **Request access**: `requestAccess({ organisationId, firstName, lastName, email, phone })`, which notifies the organisation's administrator. Results are `ok`, `already_requested` or `server_error`.
3. **Register**: the existing `register({ customerType, values })` contract is unchanged, and `values` now also carries `organisationName`. The backend must store it and create a company or association account (not only a customer) for those types. It also has to decide whether the contact person becomes the organisation's administrator.
4. **Rules to confirm:** the password rules (`PASSWORD_MIN_LENGTH`), the required fields per type, the country list, and whether a VAT number is required for companies.
5. **Pages linked from the flow but not built yet:** `/logos`, `/terms-of-purchase` and `/privacy-policy`.

## Demo data

| Input | Result |
|---|---|
| A search containing "example" | Finds Example AB (company) or Example Riding Club (association) |
| Any other search | Not found |
| A search starting with "error" | Simulated server failure |
| Email `taken@example.com` on register | "Account already exists": returns to the email field, then back to review |
| Email `taken@example.com` on request access | "Already requested" |
| Any email starting with `error@` | Simulated server failure |

## Validated (2026-11-30)

- **Horizontal overflow:** none at 320, 375, 390, 430, 768, 1024, 1280, 1440 and 1920px. Screens checked: the chooser, the find step, the found state, and a not-found result for a long name with no spaces.
- **Keyboard:** focus moves to each new screen's heading. Field errors focus the first invalid field. The terms error focuses the checkbox. Review edits return to the review step.
- **Not yet checked:** real devices and a screen reader pass.
