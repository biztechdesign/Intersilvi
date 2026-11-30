"use client";

import { useRef, useState, type FormEvent, type ReactNode } from "react";
import { Alert, Button, ButtonLink, Field, Icon, Select, TextInput, Textarea, describedBy } from "@/design-system";
import { submitContact, type SubmitResult } from "@/lib/contact/adapter";
import { DEFAULT_SAMPLE_COUNTRY, allFields, sampleCountries, type ContactField, type ContactFormDef } from "@/lib/contact/forms";
import { emailError } from "@/lib/auth/validate";
import { HOME } from "../base";

type Values = Record<string, string>;
type Errors = Record<string, string | undefined>;

const idOf = (type: string, key: string) => `contact-${type}-${key}`;

function check(def: ContactFormDef, v: Values): Errors {
  const e: Errors = {};
  for (const f of allFields(def)) {
    const value = (v[f.key] ?? "").trim();
    if (f.kind === "email") e[f.key] = emailError(value);
    else if (f.required && !value) e[f.key] = `Enter your ${f.label.toLowerCase()}.`;
    else if (f.kind === "tel" && value && !/^[+()\d\s-]{6,}$/.test(value)) e[f.key] = "Enter a phone number like +46 479 100 70.";
  }
  return e;
}

/**
 * One form component for both enquiry types, built from the definition in lib/contact/forms.ts.
 * Mounted for the lifetime of the page (hidden when not selected) so typed values survive switching the enquiry type.
 * Success is shown ONLY when the endpoint confirms (status "sent"). Without an endpoint the form prepares an email and
 * says so honestly; it never claims delivery.
 */
export function ContactForm({ def, hidden, aside }: { def: ContactFormDef; hidden: boolean; aside?: ReactNode }) {
  const initial: Values = Object.fromEntries(allFields(def).map((f) => [f.key, f.kind === "country" ? DEFAULT_SAMPLE_COUNTRY : ""]));
  const [v, setV] = useState<Values>(initial);
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<SubmitResult | null>(null);
  const [summary, setSummary] = useState(false);
  /* Set at once (state would lag behind a fast double click), so a request is never sent twice. */
  const sending = useRef(false);

  const set = (k: string) => (e: { target: { value: string } }) => setV((p) => ({ ...p, [k]: e.target.value }));
  const recheck = (k: string) => () => {
    if (errors[k]) setErrors((p) => ({ ...p, [k]: check(def, v)[k] }));
  };

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (sending.current) return;
    const next = check(def, v);
    setErrors(next);
    setSummary(false);
    const first = allFields(def).find((f) => next[f.key]);
    if (first) {
      setSummary(true);
      return document.getElementById(idOf(def.type, first.key))?.focus();
    }
    sending.current = true;
    setBusy(true);
    setResult(null);
    const r = await submitContact(def, Object.fromEntries(Object.entries(v).map(([k, val]) => [k, val.trim()])));
    sending.current = false;
    setBusy(false);
    setResult(r);
    if (r.status === "draft") window.location.href = r.mailto;
  }

  function field(f: ContactField) {
    const id = idOf(def.type, f.key);
    const err = errors[f.key];
    const common = { id, name: f.key, value: v[f.key] ?? "", onChange: set(f.key), onBlur: recheck(f.key), required: f.required, "aria-invalid": err ? (true as const) : undefined, "aria-describedby": describedBy(id, { error: err, help: f.help }) };
    let control: ReactNode;
    if (f.kind === "textarea") control = <Textarea rows={f.required ? 6 : 4} {...common} />;
    else if (f.kind === "country")
      control = (
        <Select autoComplete={f.autoComplete} {...common}>
          {sampleCountries.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </Select>
      );
    else control = <TextInput type={f.kind === "text" ? "text" : f.kind} inputMode={f.kind === "tel" ? "tel" : f.kind === "email" ? "email" : undefined} autoComplete={f.autoComplete} autoCapitalize={f.kind === "email" ? "none" : undefined} spellCheck={f.kind === "email" ? false : undefined} {...common} />;
    return (
      <Field key={f.key} id={id} label={f.label} optional={!f.required} error={err} help={f.help}>
        {control}
      </Field>
    );
  }

  if (hidden) return <div hidden aria-hidden="true" />;

  if (result?.status === "sent")
    return (
      <div role="status" className="grid gap-5 rounded-lg border border-line bg-surface p-6 sm:p-8">
        <span className="grid h-12 w-12 place-items-center rounded-full bg-status-success-surface text-status-success">
          <Icon name="check-circle" size={26} />
        </span>
        <div>
          <h2 className="text-h3">{def.success.title}</h2>
          <p className="mt-2 max-w-[48ch] text-body text-fg-secondary">{def.success.body}</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <ButtonLink href={HOME} variant="primary">
            Back to the homepage
          </ButtonLink>
          <Button
            variant="outline"
            onClick={() => {
              setResult(null);
              setV(initial);
            }}
          >
            Send another
          </Button>
        </div>
      </div>
    );

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-6" aria-labelledby={`${def.type}-heading`}>
      <div>
        <h2 id={`${def.type}-heading`} className="text-h3">
          {def.heading}
        </h2>
        <p className="mt-2 max-w-[60ch] text-body text-fg-secondary">{def.intro}</p>
      </div>
      {aside}
      {summary ? <Alert tone="error">Check the highlighted fields and try again.</Alert> : null}
      {result?.status === "error" ? <Alert tone="error">{result.message}</Alert> : null}
      {result?.status === "draft" ? (
        <Alert
          tone="info"
          title="Your email is ready to send"
          action={
            <Button variant="outline" size="sm" onClick={() => (window.location.href = result.mailto)}>
              Open the email again
            </Button>
          }
        >
          We opened your email app with your message filled in. We only receive it when you send that email. Your details are still here if you need to change them.
        </Alert>
      ) : null}
      <fieldset disabled={busy} className="grid min-w-0 gap-6 border-0 p-0">
        {def.groups.map((g, gi) => {
          const rows: ContactField[][] = [];
          for (let i = 0; i < g.fields.length; i++) {
            const f = g.fields[i]!;
            if (f.pair && g.fields[i + 1]) rows.push([f, g.fields[++i]!]);
            else rows.push([f]);
          }
          return (
            <div key={gi} className="grid gap-5">
              {g.title ? <h3 className="border-b border-line pb-2 text-h5">{g.title}</h3> : null}
              {rows.map((r) =>
                r.length === 2 ? (
                  <div key={r[0]!.key} className="grid gap-5 sm:grid-cols-2">
                    {r.map(field)}
                  </div>
                ) : (
                  field(r[0]!)
                ),
              )}
            </div>
          );
        })}
      </fieldset>
      <div>
        <Button type="submit" variant="accent" size="md" loading={busy} iconEnd={busy ? undefined : "arrow-right"} className="w-full sm:w-auto">
          {busy ? "Sending…" : def.submitLabel}
        </Button>
      </div>
    </form>
  );
}
