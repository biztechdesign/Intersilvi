"use client";

import { useState, type FormEvent } from "react";
import { Alert, Button, ButtonLink, Field, Icon, Panel, TextInput, describedBy } from "@/design-system";
import { authAdapter, type OrganisationMatch } from "@/lib/auth/adapter";
import { emailError } from "@/lib/auth/validate";
import type { FlowDef } from "@/lib/auth/registration";
import { BASE } from "../base";
import { InfoNote, PanelHeading } from "./parts";

export type FindState =
  | { status: "idle" }
  | { status: "found"; query: string; match: OrganisationMatch }
  | { status: "not-found"; query: string }
  | { status: "request"; query: string; match: OrganisationMatch }
  | { status: "requested"; match: OrganisationMatch; email: string };

/** Heading and intro for the find step in each state (the h1 is owned by the flow). */
export function findHeading(flow: FlowDef, state: FindState) {
  const f = flow.find!;
  switch (state.status) {
    case "found":
      return { title: `${flow.label} found`, intro: f.foundIntro };
    case "not-found":
      return { title: `${flow.label} not found`, intro: f.notFoundIntro };
    case "request":
      return { title: "Request access", intro: `Tell us who you are and we will ask ${state.match.name}'s administrator to add you as a user.` };
    case "requested":
      return { title: "Request sent", intro: f.nextHappensBody };
    default:
      return { title: flow.steps.find((s) => s.kind === "find")!.title, intro: flow.steps.find((s) => s.kind === "find")!.intro };
  }
}

const phoneError = (v: string) => (!v.trim() ? "Enter your phone." : !/^[+()\d\s-]{6,}$/.test(v.trim()) ? "Enter a phone number like +46 479 100 70." : undefined);

/**
 * Find step for company and association flows: search by name, then either request access to the match or continue
 * to create a new organisation. The search query becomes the organisation name when a new one is created.
 */
export function FindOrganisation({
  flow,
  state,
  setState,
  onCreateNew,
}: {
  flow: FlowDef;
  state: FindState;
  setState: (s: FindState) => void;
  onCreateNew: (name: string) => void;
}) {
  const f = flow.find!;
  const Label = flow.label;
  const [query, setQuery] = useState(state.status === "found" || state.status === "not-found" || state.status === "request" ? state.query : "");
  const [error, setError] = useState<string>();
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function search(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const q = query.trim();
    if (q.length < 2) {
      setError(`Enter at least 2 characters of the ${flow.noun} name.`);
      document.getElementById("find-name")?.focus();
      return;
    }
    setError(undefined);
    setFormError(null);
    setBusy(true);
    const r = await authAdapter.findOrganisation(flow.type as "company" | "association", q);
    setBusy(false);
    if (!r.ok) {
      setFormError("We couldn't search right now. Please try again in a moment.");
      return;
    }
    setState(r.match ? { status: "found", query: q, match: r.match } : { status: "not-found", query: q });
  }

  if (state.status === "found")
    return (
      <div className="grid gap-5">
        <Panel className="sm:p-card-lg grid gap-5">
          <PanelHeading icon="check-circle" tone="success" title={f.foundTitle} body={f.foundQuestion} />
          <OrganisationCard flow={flow} match={state.match} />
          <div className="grid gap-3">
            <Button variant="primary" block iconEnd="arrow-right" onClick={() => setState({ status: "request", query: state.query, match: state.match })}>
              {f.requestLabel}
            </Button>
            <p className="flex items-center gap-3 text-caption text-fg-muted before:h-px before:flex-1 before:bg-line after:h-px after:flex-1 after:bg-line">or</p>
            <ButtonLink href={`${BASE}/account/register/personal`} variant="outline" block iconEnd="arrow-right">
              Create a personal account instead
            </ButtonLink>
            <Button variant="text" className="justify-self-center" onClick={() => setState({ status: "idle" })}>
              {`This is not my ${flow.noun}`}
            </Button>
          </div>
        </Panel>
        <InfoNote title="What happens next?">{f.nextHappensBody}</InfoNote>
      </div>
    );

  if (state.status === "not-found")
    return (
      <div className="grid gap-5">
        <Panel className="sm:p-card-lg grid gap-5">
          <PanelHeading
            icon="search"
            tone="warning"
            title={f.notFoundPanelTitle}
            body={
              <>
                We could not find {flow.noun === "association" ? "an" : "a"} {flow.noun} with the name <strong className="text-fg [overflow-wrap:anywhere]">“{state.query}”</strong> in our system.
              </>
            }
          />
          <p className="text-body-sm text-fg-secondary">
            You can now continue and create a new {flow.noun} account. After registration, you can add users, upload logos and place orders on behalf of the {flow.noun}.
          </p>
          <div className="grid gap-3">
            <Button variant="primary" block iconEnd="arrow-right" onClick={() => onCreateNew(state.query)}>
              {f.createLabel}
            </Button>
            <Button variant="outline" block onClick={() => setState({ status: "idle" })}>
              {f.searchAgainLabel}
            </Button>
          </div>
        </Panel>
        <InfoNote icon="lightbulb" title="Not sure about the name?">
          {f.notSureBody}
        </InfoNote>
      </div>
    );

  if (state.status === "request") return <RequestAccess flow={flow} match={state.match} onBack={() => setState({ status: "found", query: state.query, match: state.match })} onSent={(email) => setState({ status: "requested", match: state.match, email })} />;

  if (state.status === "requested")
    return (
      <div className="grid gap-5">
        <Alert tone="success" title={`We have sent your request to ${state.match.name}`}>
          We will email {state.email} when the administrator has added you as a user.
        </Alert>
        <div className="grid gap-3 sm:grid-flow-col sm:justify-start">
          <ButtonLink href={BASE || "/"} variant="primary" iconEnd="arrow-right">
            Continue shopping
          </ButtonLink>
          <ButtonLink href={`${BASE}/account/register/personal`} variant="outline">
            Create a personal account
          </ButtonLink>
        </div>
      </div>
    );

  return (
    <div className="grid gap-5 xl:grid-cols-12 xl:items-start">
      <Panel className="sm:p-card-lg xl:col-span-7">
        <form onSubmit={search} noValidate className="grid gap-5" role="search" aria-label={`Search for ${flow.noun}`}>
          <PanelHeading icon={flow.icon} title={`Search for ${flow.noun}`} />
          {formError ? <Alert tone="error">{formError}</Alert> : null}
          <Field id="find-name" label={`${Label} name`} error={error}>
            <TextInput
              id="find-name"
              name="organisationName"
              type="search"
              enterKeyHint="search"
              autoComplete="organization"
              placeholder={f.placeholder}
              required
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-invalid={error ? true : undefined}
              aria-describedby={describedBy("find-name", { error })}
            />
          </Field>
          <Button type="submit" variant="primary" block loading={busy} iconEnd={busy ? undefined : "search"}>
            {busy ? "Searching…" : `Search ${flow.noun}`}
          </Button>
        </form>
      </Panel>
      <div className="xl:col-span-5">
        <InfoNote title={f.whyTitle}>
          {f.whyBody} If it is not registered yet, you can create a new {flow.noun} account in the next step.
        </InfoNote>
      </div>
    </div>
  );
}

function OrganisationCard({ flow, match }: { flow: FlowDef; match: OrganisationMatch }) {
  return (
    <div className="flex items-start gap-4 rounded-md bg-surface-alt p-card-sm sm:p-card">
      <PanelIcon flow={flow} />
      <div className="min-w-0">
        <h3 className="text-h6 [overflow-wrap:anywhere]">{match.name}</h3>
        <ul className="mt-1 grid text-body-sm text-fg-secondary">
          <li>{match.location}</li>
          <li className="ds-numeric">Customer since {match.customerSince}</li>
          <li className="ds-numeric">
            {match.users} {match.users === 1 ? "user" : "users"}
          </li>
        </ul>
      </div>
    </div>
  );
}

function PanelIcon({ flow }: { flow: FlowDef }) {
  return (
    <span aria-hidden="true" className="grid h-11 w-11 flex-none place-items-center rounded-full bg-surface text-fg shadow-xs">
      <Icon name={flow.icon} size={22} />
    </span>
  );
}

/** Who is asking for access. Sent to the organisation's administrator through the adapter. */
function RequestAccess({ flow, match, onBack, onSent }: { flow: FlowDef; match: OrganisationMatch; onBack: () => void; onSent: (email: string) => void }) {
  const [v, setV] = useState({ firstName: "", lastName: "", email: "", phone: "" });
  const [errors, setErrors] = useState<Partial<Record<keyof typeof v, string>>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const check = (vals: typeof v) => ({
    firstName: vals.firstName.trim() ? undefined : "Enter your first name.",
    lastName: vals.lastName.trim() ? undefined : "Enter your last name.",
    email: emailError(vals.email),
    phone: phoneError(vals.phone),
  });

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const next = check(v);
    setErrors(next);
    setFormError(null);
    const first = (Object.keys(next) as (keyof typeof v)[]).find((k) => next[k]);
    if (first) return document.getElementById(`req-${first}`)?.focus();
    setBusy(true);
    const r = await authAdapter.requestAccess({ organisationId: match.id, ...v });
    setBusy(false);
    if (r.ok) return onSent(v.email.trim());
    setFormError(r.code === "already_requested" ? `You have already asked to join ${match.name}. The administrator will be in touch.` : "Something went wrong on our side. Your details are still here, so please try again in a moment.");
  }

  const input = (k: keyof typeof v, label: string, attrs: Record<string, unknown>) => (
    <Field id={`req-${k}`} label={label} error={errors[k]}>
      <TextInput
        id={`req-${k}`}
        name={k}
        required
        value={v[k]}
        onChange={(e) => setV((p) => ({ ...p, [k]: e.target.value }))}
        onBlur={() => errors[k] && setErrors((p) => ({ ...p, [k]: check(v)[k] }))}
        aria-invalid={errors[k] ? true : undefined}
        aria-describedby={describedBy(`req-${k}`, { error: errors[k] })}
        {...attrs}
      />
    </Field>
  );

  return (
    <Panel className="sm:p-card-lg">
      <form onSubmit={submit} noValidate className="grid gap-5">
        <PanelHeading icon={flow.icon} title={match.name} body={`${match.location} · ${match.users} users`} />
        {formError ? <Alert tone="error">{formError}</Alert> : null}
        <fieldset disabled={busy} className="grid min-w-0 gap-5 border-0 p-0">
          <legend className="sr-only">Your details</legend>
          <div className="grid gap-5 sm:grid-cols-2">
            {input("firstName", "First name", { autoComplete: "given-name" })}
            {input("lastName", "Last name", { autoComplete: "family-name" })}
          </div>
          {input("email", "Email address", { type: "email", inputMode: "email", autoComplete: "email", autoCapitalize: "none", spellCheck: false })}
          {input("phone", "Phone", { type: "tel", inputMode: "tel", autoComplete: "tel", placeholder: "+46 70 123 45 67" })}
        </fieldset>
        <StepActions onBack={onBack} backLabel="Back" submitLabel={busy ? "Sending request…" : "Send request"} busy={busy} />
      </form>
    </Panel>
  );
}

/** Back + continue row. Phones: continue first and full width (thumb reach); from 640px: back left, continue right. */
export function StepActions({ onBack, backLabel = "Back", submitLabel, busy, submitIcon = "arrow-right" }: { onBack?: () => void; backLabel?: string; submitLabel: string; busy?: boolean; submitIcon?: "arrow-right" | "check" }) {
  return (
    <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
      {onBack ? (
        <Button variant="outline" onClick={onBack} disabled={busy} iconStart="chevron-left" className="w-full sm:w-auto">
          {backLabel}
        </Button>
      ) : (
        <span />
      )}
      <Button type="submit" variant="primary" loading={busy} iconEnd={busy ? undefined : submitIcon} className="w-full sm:w-auto">
        {submitLabel}
      </Button>
    </div>
  );
}
