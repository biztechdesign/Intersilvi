/**
 * Registration flows, as data. One flow per account type (company, association, personal / kennel); the screens are
 * built from these definitions by one set of components, so a type differs only by its copy and its steps.
 *
 * Content comes from the client's registration screenshots (2026-11). Two deliberate additions:
 *  - "Email address" sits in the account details step: the screenshots have no email field, but the account signs in
 *    with an email address and the existing register contract requires one.
 *  - Terms and privacy consent is asked on the review step for every type (the screenshots show it for personal only).
 */
import type { IconName } from "@/design-system";

export type AccountType = "company" | "association" | "personal";

/** The customer type the existing register contract expects. */
export const CUSTOMER_TYPE: Record<AccountType, "company" | "association" | "individual"> = {
  company: "company",
  association: "association",
  personal: "individual",
};

export type FieldKey =
  | "organisationName"
  | "email"
  | "password"
  | "confirm"
  | "firstName"
  | "lastName"
  | "phone"
  | "street"
  | "city"
  | "postalCode"
  | "country"
  | "region"
  | "vatNumber";

export interface FieldDef {
  label: string;
  required: boolean;
  placeholder?: string;
  /** Two short fields share a row from 640px. */
  pairWithNext?: boolean;
}

const baseFields: Record<FieldKey, FieldDef> = {
  organisationName: { label: "Name", required: true },
  email: { label: "Email address", required: true },
  password: { label: "Password", required: true },
  confirm: { label: "Confirm password", required: true },
  firstName: { label: "First name", required: true, pairWithNext: true },
  lastName: { label: "Last name", required: true },
  phone: { label: "Phone", required: true, placeholder: "+46 70 123 45 67" },
  street: { label: "Street address", required: true },
  city: { label: "City", required: true, pairWithNext: true },
  postalCode: { label: "Postal code", required: true },
  country: { label: "Country", required: true },
  region: { label: "State / province", required: false },
  vatNumber: { label: "VAT number", required: false },
};

export const countries = ["Sweden", "Norway", "Denmark", "Finland", "Germany", "United Kingdom"];
export const DEFAULT_COUNTRY = "Sweden";

export type StepKind = "type" | "find" | "fields" | "review";

export interface StepDef {
  id: string;
  /** Stepper label. */
  label: string;
  /** Stepper hint under the label while the step is ahead or current. */
  hint: string;
  kind: StepKind;
  /** Page title (h1) and intro for the step. */
  title: string;
  intro: string;
  /** The form card heading for a fields step. */
  panel?: { icon: IconName; title: string; body: string };
  fields?: FieldKey[];
}

export interface FlowDef {
  type: AccountType;
  /** "Company", "Association", "Personal / Kennel". */
  label: string;
  /** Lower-case noun for running text: "company", "association", "account". */
  noun: string;
  icon: IconName;
  /** Breadcrumb label for the flow. */
  crumb: string;
  /** Label overrides for this type. */
  fieldLabels: Partial<Record<FieldKey, Partial<FieldDef>>>;
  steps: StepDef[];
  /** Organisation flows: the find step's copy. */
  find?: {
    placeholder: string;
    whyTitle: string;
    whyBody: string;
    cantFindTitle: string;
    cantFindBody: string;
    foundTitle: string;
    foundQuestion: string;
    foundIntro: string;
    requestLabel: string;
    notFoundIntro: string;
    notFoundPanelTitle: string;
    createLabel: string;
    searchAgainLabel: string;
    nextHappensBody: string;
    notSureBody: string;
  };
  done: { title: string; body: string };
  createLabel: string;
}

const typeStep = (label: string): StepDef => ({ id: "type", label: "Account type", hint: label, kind: "type", title: "", intro: "" });

const contactStep = (noun: string): StepDef => ({
  id: "contact",
  label: "Contact person",
  hint: "Fill in your details",
  kind: "fields",
  title: "Contact person",
  intro: `Enter your information as the main contact person for the ${noun}.`,
  panel: { icon: "user", title: "Your information", body: `You will be the main contact person and administrator for the ${noun}.` },
  fields: ["firstName", "lastName", "phone"],
});

const addressStep = (title: string, intro: string): StepDef => ({
  id: "address",
  label: title,
  hint: "Fill in address information",
  kind: "fields",
  title,
  intro,
  panel: { icon: "pin", title, body: intro },
  fields: ["street", "city", "postalCode", "country", "region", "vatNumber"],
});

const reviewStep = (noun: string): StepDef => ({
  id: "review",
  label: "Review and create",
  hint: "Check your information",
  kind: "review",
  title: `Review and create ${noun}`,
  intro: "Please check that the information is correct before you create your account.",
});

function organisationFlow(type: "company" | "association", Label: string, noun: string, icon: IconName, example: string): FlowDef {
  return {
    type,
    label: Label,
    noun,
    icon,
    crumb: `${Label} account`,
    fieldLabels: { organisationName: { label: `${Label} name` } },
    steps: [
      typeStep(Label),
      {
        id: "find",
        label: `Find ${noun}`,
        hint: `Search for your ${noun}`,
        kind: "find",
        title: `Find your ${noun}`,
        intro: `Enter your ${noun} name to check whether it already has an account with Inter Silvi.`,
      },
      {
        id: "details",
        label: `${Label} details`,
        hint: "Fill in information",
        kind: "fields",
        title: `Create a new ${noun} account`,
        intro: `Please fill in the ${noun} information below.`,
        panel: { icon, title: `${Label} information`, body: `Enter the ${noun} details and choose a secure password for your account.` },
        fields: ["organisationName", "email", "password", "confirm"],
      },
      contactStep(`${noun} account`),
      addressStep(`${Label} address`, `Enter the ${noun}'s address and tax information.`),
      reviewStep(`${noun} account`),
    ],
    find: {
      placeholder: `e.g. ${example}`,
      whyTitle: "Why search first?",
      whyBody: `If your ${noun} already has an account, you do not need to create a new one. We will help you get connected as a user, so you can use its logos and order history and place orders on its behalf.`,
      cantFindTitle: `Can't find your ${noun}?`,
      cantFindBody: `If you cannot find your ${noun}, it is not yet registered with us and you can create a new ${noun} account in the next step.`,
      foundTitle: `We found this ${noun}`,
      foundQuestion: `Is this your ${noun}?`,
      foundIntro: `This ${noun} already exists in our system. You can be added as a user so that you can place orders on behalf of the ${noun}.`,
      requestLabel: `Request access to this ${noun}`,
      notFoundIntro: `We could not find this ${noun} in our system. You can now create a new ${noun} account.`,
      notFoundPanelTitle: `No matching ${noun} found`,
      createLabel: `Create a new ${noun} account`,
      searchAgainLabel: `Search for another ${noun}`,
      nextHappensBody: `We will send a request to the ${noun}'s administrator. When you have been added as a user, you can access the ${noun}'s logos, order history and place orders on its behalf.`,
      notSureBody: `Try searching with a different spelling or a shorter version of the ${noun} name.`,
    },
    done: {
      title: `Your ${noun} account has been created`,
      body: `Thank you for creating an account with Intersilvi. You can now sign in, add users, upload logos and place orders on behalf of the ${noun}.`,
    },
    createLabel: `Create ${noun} account`,
  };
}

export const flows: Record<AccountType, FlowDef> = {
  company: organisationFlow("company", "Company", "company", "apartment", "Example AB"),
  association: organisationFlow("association", "Association", "association", "groups", "Example Riding Club"),
  personal: {
    type: "personal",
    label: "Personal / Kennel",
    noun: "personal account",
    icon: "user",
    crumb: "Personal account",
    fieldLabels: { organisationName: { label: "Personal or kennel name" } },
    steps: [
      typeStep("Personal / Kennel"),
      {
        id: "details",
        label: "Account details",
        hint: "Fill in information",
        kind: "fields",
        title: "Create a new personal account",
        intro: "Please fill in the account information below.",
        panel: { icon: "user", title: "Account details", body: "Enter your personal or kennel name and choose a secure password for your account." },
        fields: ["organisationName", "email", "password", "confirm"],
      },
      contactStep("account"),
      addressStep("Address", "Enter your address and tax information."),
      reviewStep("personal account"),
    ],
    done: {
      title: "Your personal account has been created",
      body: "Thank you for creating an account with Intersilvi. You can now sign in and start placing orders.",
    },
    createLabel: "Create personal account",
  },
};

export const ACCOUNT_TYPES: AccountType[] = ["company", "association", "personal"];

export function fieldDef(flow: FlowDef, key: FieldKey): FieldDef {
  return { ...baseFields[key], ...flow.fieldLabels[key] };
}

/** Review sections: which steps' fields are read back, under which heading. */
export function reviewSections(flow: FlowDef) {
  return flow.steps
    .filter((s) => s.kind === "fields")
    .map((s) => ({ stepId: s.id, title: s.panel!.title, icon: s.panel!.icon, fields: s.fields!.filter((k) => k !== "password" && k !== "confirm") }));
}

/** Chooser page copy. */
export const chooser: Record<AccountType, { title: string; body: string; check?: string; cta: string }> = {
  company: {
    title: "Company",
    body: "For companies where multiple people place orders from the same account. Collect users, logos and order history in one shared company account.",
    check: "We will first check if the company already exists in our system.",
    cta: "Create a company account",
  },
  association: {
    title: "Association",
    body: "For associations and clubs where multiple people place orders from the same account. Collect users, logos and order history in one shared association account.",
    check: "We will first check if the association already exists in our system.",
    cta: "Create an association account",
  },
  personal: {
    title: "Personal / Kennel",
    body: "For private individuals and kennels. A personal account can also be connected as a user to an existing company or association.",
    cta: "Create a personal account",
  },
};
