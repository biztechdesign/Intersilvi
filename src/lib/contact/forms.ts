import { countries, DEFAULT_COUNTRY } from "@/lib/auth/registration";

/**
 * Contact form definitions, as data. One generic form component renders either definition, so a field is added,
 * removed or reordered here and nowhere else.
 *
 * What is NOT here, on purpose: a subject routing list, an attachment, a message length limit and any sample
 * eligibility rule (country, quantity, price). None of them is confirmed by the backend or the business yet
 * (see docs/CONTACT-US.md).
 */
export type EnquiryType = "general" | "samples";

export type FieldKind = "text" | "email" | "tel" | "textarea" | "country";

export interface ContactField {
  key: string;
  label: string;
  kind: FieldKind;
  required: boolean;
  autoComplete?: string;
  help?: string;
  /** Pairs with the next field on one row from 640px. */
  pair?: boolean;
}

export interface ContactGroup {
  title?: string;
  fields: ContactField[];
}

export interface ContactFormDef {
  type: EnquiryType;
  heading: string;
  intro: string;
  submitLabel: string;
  /** Used as the email subject, and sent with the fields. */
  subject: string;
  groups: ContactGroup[];
  success: { title: string; body: string };
}

export const enquiryTypes: { id: EnquiryType; icon: "chat" | "palette"; title: string; body: string }[] = [
  { id: "general", icon: "chat", title: "General enquiry", body: "Questions about products, orders, delivery or anything else." },
  { id: "samples", icon: "palette", title: "Ribbon colour samples", body: "Request a physical ribbon colour sample set." },
];

export const DEFAULT_ENQUIRY: EnquiryType = "general";

export const forms: Record<EnquiryType, ContactFormDef> = {
  general: {
    type: "general",
    heading: "Send us a message",
    intro: "Tell us what you need and we will get back to you.",
    submitLabel: "Send enquiry",
    subject: "Enquiry from the website",
    groups: [
      {
        fields: [
          { key: "name", label: "Name", kind: "text", required: true, autoComplete: "name" },
          { key: "email", label: "Email address", kind: "email", required: true, autoComplete: "email" },
          { key: "phone", label: "Phone number", kind: "tel", required: false, autoComplete: "tel" },
          { key: "orderNumber", label: "Order number", kind: "text", required: false, autoComplete: "off", help: "Include it if your question is about an order." },
          { key: "message", label: "Message", kind: "textarea", required: true },
        ],
      },
    ],
    success: { title: "Your message has been sent", body: "Thank you for contacting us. Our team will review your enquiry." },
  },
  samples: {
    type: "samples",
    heading: "Order ribbon colour samples",
    intro: "Receive a set of ribbon colour samples so you can compare the colours before placing your order.",
    submitLabel: "Request colour samples",
    subject: "Ribbon colour sample request",
    groups: [
      {
        title: "Your details",
        fields: [
          { key: "firstName", label: "First name", kind: "text", required: true, autoComplete: "given-name", pair: true },
          { key: "lastName", label: "Last name", kind: "text", required: true, autoComplete: "family-name" },
          { key: "email", label: "Email address", kind: "email", required: true, autoComplete: "email" },
          { key: "organisation", label: "Organisation", kind: "text", required: false, autoComplete: "organization" },
        ],
      },
      {
        title: "Delivery address",
        fields: [
          { key: "street", label: "Street address", kind: "text", required: true, autoComplete: "street-address" },
          { key: "postalCode", label: "Postal code", kind: "text", required: true, autoComplete: "postal-code", pair: true },
          { key: "city", label: "City", kind: "text", required: true, autoComplete: "address-level2" },
          { key: "country", label: "Country", kind: "country", required: true, autoComplete: "country-name" },
        ],
      },
      { title: "Additional information", fields: [{ key: "message", label: "Message", kind: "textarea", required: false }] },
    ],
    success: { title: "Your sample request has been received", body: "Thank you. We have received your request for ribbon colour samples." },
  },
};

export const sampleCountries = countries;
export const DEFAULT_SAMPLE_COUNTRY = DEFAULT_COUNTRY;

export const allFields = (def: ContactFormDef) => def.groups.flatMap((g) => g.fields);
