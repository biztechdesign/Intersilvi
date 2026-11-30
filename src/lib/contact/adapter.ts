import { contact } from "@/content/site";
import { allFields, type ContactFormDef } from "./forms";

/**
 * Contact submission. There is NO contact or sample-request API in this project yet, so nothing here invents one.
 *
 *  1. If NEXT_PUBLIC_CONTACT_ENDPOINT is set, the form POSTs JSON to it and reports success ONLY for a 2xx answer.
 *     Contract needed from the backend:  POST { type, subject, fields: { [fieldKey]: string } }  ->  2xx accepted,
 *     any other status = failed (an error body with a "message" string is shown to the customer if present).
 *  2. Otherwise the form prepares an email to the customer-service address. Nothing has been sent at that point (the
 *     customer's email app has to send it), so the page says exactly that and never shows a success message.
 */
export type SubmitResult =
  | { status: "sent" }
  | { status: "draft"; mailto: string }
  | { status: "error"; reason: "network" | "server"; message: string };

export const contactEndpoint = process.env.NEXT_PUBLIC_CONTACT_ENDPOINT;

export function buildMailto(def: ContactFormDef, values: Record<string, string>): string {
  const lines = allFields(def)
    .filter((f) => (values[f.key] ?? "").trim())
    .map((f) => (f.kind === "textarea" ? `\n${f.label}:\n${values[f.key]!.trim()}` : `${f.label}: ${values[f.key]!.trim()}`));
  return `mailto:${contact.email}?subject=${encodeURIComponent(def.subject)}&body=${encodeURIComponent(lines.join("\n"))}`;
}

export async function submitContact(def: ContactFormDef, values: Record<string, string>): Promise<SubmitResult> {
  if (!contactEndpoint) return { status: "draft", mailto: buildMailto(def, values) };
  try {
    const res = await fetch(contactEndpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: def.type, subject: def.subject, fields: values }),
    });
    if (res.ok) return { status: "sent" };
    let message = "We couldn't send your request. Please try again in a moment.";
    try {
      const body = (await res.json()) as { message?: unknown };
      if (typeof body.message === "string" && body.message) message = body.message;
    } catch {
      /* keep the default message */
    }
    return { status: "error", reason: "server", message };
  } catch {
    return { status: "error", reason: "network", message: "We couldn't reach our server. Check your connection and try again." };
  }
}
