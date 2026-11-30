"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Alert, ButtonLink, Checkbox, ConfigurationSummary, Field, Panel, Select, StepIndicator, TextInput, cx, describedBy } from "@/design-system";
import { authAdapter } from "@/lib/auth/adapter";
import { AUTH_ROUTES, PASSWORD_MIN_LENGTH } from "@/lib/auth/config";
import { CUSTOMER_TYPE, DEFAULT_COUNTRY, countries, fieldDef, flows, reviewSections, type AccountType, type FieldKey, type FlowDef, type StepDef } from "@/lib/auth/registration";
import { emailError, passwordRuleError } from "@/lib/auth/validate";
import { BASE } from "../base";
import { PasswordField } from "../components/auth/PasswordField";
import { FindOrganisation, StepActions, findHeading, type FindState } from "./FindOrganisation";
import { IconBadge, PanelHeading, ScreenHeading } from "./parts";

type Values = Record<FieldKey, string>;
type Errors = Partial<Record<FieldKey, string>>;

const EMPTY: Values = { organisationName: "", email: "", password: "", confirm: "", firstName: "", lastName: "", phone: "", street: "", city: "", postalCode: "", country: DEFAULT_COUNTRY, region: "", vatNumber: "" };
const idOf = (k: FieldKey) => `reg-${k}`;

function validateField(flow: FlowDef, k: FieldKey, v: Values): string | undefined {
  const def = fieldDef(flow, k);
  const value = v[k];
  if (k === "email") return emailError(value);
  if (k === "password") return passwordRuleError(value);
  if (k === "confirm") return !value ? "Confirm your password." : value !== v.password ? "The passwords don't match." : undefined;
  if (k === "phone") return !value.trim() ? "Enter your phone." : !/^[+()\d\s-]{6,}$/.test(value.trim()) ? "Enter a phone number like +46 479 100 70." : undefined;
  if (def.required && !value.trim()) return `Enter the ${def.label.toLowerCase()}.`;
  return undefined;
}

const INPUT_ATTRS: Partial<Record<FieldKey, Record<string, unknown>>> = {
  organisationName: { autoComplete: "organization" },
  email: { type: "email", inputMode: "email", autoComplete: "email", autoCapitalize: "none", spellCheck: false },
  firstName: { autoComplete: "given-name" },
  lastName: { autoComplete: "family-name" },
  phone: { type: "tel", inputMode: "tel", autoComplete: "tel" },
  street: { autoComplete: "street-address" },
  city: { autoComplete: "address-level2" },
  postalCode: { autoComplete: "postal-code", inputMode: "text" },
  region: { autoComplete: "address-level1" },
  vatNumber: { autoComplete: "off", autoCapitalize: "characters" },
};

/**
 * One registration flow (company, association or personal / kennel), driven by its definition in lib/auth/registration.ts.
 * - Each step is a screen; the step id is kept in the URL (?step=) so the browser's back button moves between steps.
 * - Everything typed is kept while moving back and forth, after errors, and while editing from the review step.
 * - Focus moves to the screen's h1 on every step change.
 * - The account is created by the existing register contract; organisation search and access requests are new
 *   adapter calls (see lib/auth/adapter.ts).
 */
export function RegistrationFlow({ type, header }: { type: AccountType; header: ReactNode }) {
  const flow = flows[type];
  const router = useRouter();
  const steps = flow.steps;
  const [index, setIndex] = useState(1);
  const [values, setValues] = useState<Values>(EMPTY);
  const [errors, setErrors] = useState<Errors>({});
  const [find, setFind] = useState<FindState>({ status: "idle" });
  const [returnToReview, setReturnToReview] = useState(false);
  const [terms, setTerms] = useState(false);
  const [termsError, setTermsError] = useState<string>();
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);

  const step = steps[index]!;
  const reviewIndex = steps.findIndex((s) => s.kind === "review");

  /* Step changes: record in history, scroll to the top of the flow and focus the new heading. */
  const goTo = useCallback(
    (i: number, opts: { replace?: boolean } = {}) => {
      setIndex(i);
      setFormError(null);
      moved.current = true;
      const url = `${window.location.pathname}?step=${steps[i]!.id}`;
      if (opts.replace) window.history.replaceState({ ...window.history.state, regStep: i }, "", url);
      else window.history.pushState({ ...window.history.state, regStep: i }, "", url);
    },
    [steps],
  );

  useEffect(() => {
    /* A fresh visit always starts at the first real step; a ?step= left over from earlier has no data behind it. */
    window.history.replaceState({ ...window.history.state, regStep: 1 }, "", `${window.location.pathname}?step=${steps[1]!.id}`);
    const onPop = (e: PopStateEvent) => {
      const i = typeof e.state?.regStep === "number" ? e.state.regStep : 1;
      moved.current = true;
      setIndex(Math.min(Math.max(1, i), steps.length - 1));
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [steps]);

  useEffect(() => {
    if (!moved.current) return;
    moved.current = false;
    const h = headingRef.current;
    if (!h) return;
    /* Clear whatever is pinned to the top of the viewport (the sticky site header) so the heading stays visible. */
    const pinned = document
      .elementsFromPoint(window.innerWidth / 2, 1)
      .reduce((m, el) => (["sticky", "fixed"].includes(getComputedStyle(el).position) ? Math.max(m, el.getBoundingClientRect().bottom) : m), 0);
    const top = h.getBoundingClientRect().top + window.scrollY - pinned - 24;
    if (h.getBoundingClientRect().top < pinned + 8 || h.getBoundingClientRect().top > window.innerHeight / 2) window.scrollTo({ top: Math.max(0, top) });
    h.focus({ preventScroll: true });
  }, [index, done, find.status]);

  /* Warn before leaving with unsent details. */
  const dirty = !done && Object.entries(values).some(([k, v]) => k !== "country" && v !== "");
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const setFindState = (s: FindState) => {
    moved.current = true;
    setFind(s);
  };

  /* Back: the previous step, or the account-type choice from the first step. */
  function back() {
    setReturnToReview(false);
    if (index <= 1) router.push(`${BASE}${AUTH_ROUTES.register}`);
    else goTo(index - 1);
  }

  function next() {
    setReturnToReview(false);
    goTo(returnToReview ? reviewIndex : index + 1);
  }

  function submitFields(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const keys = step.fields!;
    const found: Errors = {};
    for (const k of keys) found[k] = validateField(flow, k, values);
    setErrors((p) => ({ ...p, ...found }));
    const first = keys.find((k) => found[k]);
    if (first) return document.getElementById(idOf(first))?.focus();
    next();
  }

  async function create(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    if (!terms) {
      setTermsError("Confirm that you have read and agree to the terms and the privacy policy.");
      return document.getElementById("reg-terms")?.focus();
    }
    setTermsError(undefined);
    setFormError(null);
    setBusy(true);
    const keys = steps.flatMap((s) => s.fields ?? []);
    const result = await authAdapter.register({
      customerType: CUSTOMER_TYPE[type],
      values: Object.fromEntries(keys.map((k) => [k, k === "password" || k === "confirm" ? values[k] : values[k].trim()])),
    });
    setBusy(false);
    if (result.ok) {
      moved.current = true;
      setDone(true);
      window.history.replaceState({ ...window.history.state, regStep: index }, "", `${window.location.pathname}?step=done`);
      return;
    }
    if (result.code === "email_exists") {
      setErrors((p) => ({ ...p, email: "An account with this email address already exists. Sign in instead, or use a different email address." }));
      setReturnToReview(true);
      goTo(steps.findIndex((s) => s.fields?.includes("email")));
      return;
    }
    setFormError("Something went wrong on our side. Your details are still here, so please try again in a moment.");
  }

  /* ---------- Stepper ---------- */

  const current = done ? steps.length : index;
  const searchPending = !done && step.kind === "find" && find.status !== "not-found";
  const stepDetail = (s: StepDef, i: number): ReactNode => {
    if (s.kind === "type") return flow.label;
    /* Before the search has an outcome, the later steps only apply if no account is found. */
    if (searchPending && i > index) return "If no account is found";
    if (i >= current) return s.hint;
    if (s.kind === "find") return find.status === "not-found" ? `${flow.label} not found` : "Completed";
    return "Completed";
  };
  const stepAction = (s: StepDef, i: number): ReactNode => {
    if (done || i >= current) return null;
    if (s.kind === "type")
      return (
        <Link href={`${BASE}${AUTH_ROUTES.register}`} className="inline-flex min-h-11 items-center text-caption font-semibold text-fg-link sm:min-h-0 sm:py-0.5">
          Change<span className="sr-only"> account type</span>
        </Link>
      );
    return (
      <button type="button" onClick={() => goTo(i)} className="inline-flex min-h-11 items-center text-caption font-semibold text-fg-link underline decoration-line-strong underline-offset-[0.2em] hover:decoration-fg-link sm:min-h-0 sm:py-0.5">
        Change<span className="sr-only"> {s.label.toLowerCase()}</span>
      </button>
    );
  };
  const stepperSteps = steps.map((s, i) => ({ id: s.id, label: s.label, detail: stepDetail(s, i), action: stepAction(s, i) }));

  /* ---------- Screen content ---------- */

  let heading: { title: string; intro?: ReactNode };
  let body: ReactNode;

  if (done) {
    heading = { title: flow.done.title, intro: flow.done.body };
    body = (
      <div className="grid gap-5">
        <Alert tone="success" title="You can sign in now">
          Sign in with {values.email.trim()} and the password you chose.
        </Alert>
        <div>
          <ButtonLink href={`${BASE}${AUTH_ROUTES.login}`} variant="primary" iconEnd="arrow-right" className="w-full sm:w-auto">
            Go to sign in
          </ButtonLink>
        </div>
      </div>
    );
  } else if (step.kind === "find") {
    heading = findHeading(flow, find);
    body = (
      <FindOrganisation
        flow={flow}
        state={find}
        setState={setFindState}
        onCreateNew={(name) => {
          setValues((p) => ({ ...p, organisationName: p.organisationName || name }));
          next();
        }}
      />
    );
  } else if (step.kind === "fields") {
    heading = { title: step.title, intro: step.intro };
    body = (
      <form onSubmit={submitFields} noValidate className="grid gap-6">
        <Panel className="sm:p-card-lg grid gap-6">
          <PanelHeading icon={step.panel!.icon} title={step.panel!.title} body={step.panel!.body} />
          <div className="grid gap-5">{renderRows(step.fields!)}</div>
        </Panel>
        <StepActions onBack={back} submitLabel={returnToReview ? "Save and review" : "Continue"} />
      </form>
    );
  } else {
    heading = { title: step.title, intro: step.intro };
    body = (
      <form onSubmit={create} noValidate className="grid gap-5">
        {formError ? <Alert tone="error">{formError}</Alert> : null}
        {reviewSections(flow).map((sec) => (
          <ConfigurationSummary
            key={sec.stepId}
            title={sec.title}
            icon={sec.icon}
            titleAs="h2"
            onEdit={() => {
              setReturnToReview(true);
              goTo(steps.findIndex((s) => s.id === sec.stepId));
            }}
            items={sec.fields.map((k) => ({ label: fieldDef(flow, k).label, value: <span className="[overflow-wrap:anywhere]">{values[k].trim() || "–"}</span> }))}
          />
        ))}
        <div className="grid gap-2">
          <Checkbox
            id="reg-terms"
            name="terms"
            checked={terms}
            onChange={(e) => {
              setTerms(e.target.checked);
              if (e.target.checked) setTermsError(undefined);
            }}
            aria-invalid={termsError ? true : undefined}
            aria-describedby={termsError ? "reg-terms-error" : undefined}
            label={
              <>
                I have read and agree to the{" "}
                <Link href={`${BASE}/terms-of-purchase`} target="_blank" rel="noopener" className="font-semibold text-fg-link">
                  terms and conditions<span className="sr-only"> (opens in a new tab)</span>
                </Link>{" "}
                and the{" "}
                <Link href={`${BASE}/privacy-policy`} target="_blank" rel="noopener" className="font-semibold text-fg-link">
                  privacy policy<span className="sr-only"> (opens in a new tab)</span>
                </Link>
                .
              </>
            }
          />
          {termsError ? (
            <p id="reg-terms-error" className="pl-8 text-body-sm font-semibold text-status-error">
              {termsError}
            </p>
          ) : null}
        </div>
        <StepActions onBack={back} submitLabel={busy ? "Creating account…" : flow.createLabel} busy={busy} />
      </form>
    );
  }

  function renderRows(keys: FieldKey[]) {
    const rows: FieldKey[][] = [];
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i]!;
      const nxt = keys[i + 1];
      if (fieldDef(flow, k).pairWithNext && nxt) {
        rows.push([k, nxt]);
        i++;
      } else rows.push([k]);
    }
    return rows.map((r) =>
      r.length === 2 ? (
        <div key={r.join("-")} className="grid gap-5 sm:grid-cols-2">
          {r.map(renderField)}
        </div>
      ) : (
        renderField(r[0]!)
      ),
    );
  }

  function renderField(k: FieldKey) {
    const def = fieldDef(flow, k);
    const common = {
      id: idOf(k),
      value: values[k],
      onChange: (e: { target: { value: string } }) => setValues((p) => ({ ...p, [k]: e.target.value })),
      onBlur: () => {
        if (errors[k]) setErrors((p) => ({ ...p, [k]: validateField(flow, k, values) }));
      },
      required: def.required,
      "aria-invalid": errors[k] ? (true as const) : undefined,
    };
    if (k === "password")
      return <PasswordField key={k} name="password" label={def.label} autoComplete="new-password" error={errors.password} help={`Use at least ${PASSWORD_MIN_LENGTH} characters.`} {...common} />;
    if (k === "confirm") return <PasswordField key={k} name="confirmPassword" label={def.label} autoComplete="new-password" error={errors.confirm} {...common} />;
    const describe = { "aria-describedby": describedBy(idOf(k), { error: errors[k] }) };
    return (
      <Field key={k} id={idOf(k)} label={def.label} optional={!def.required} error={errors[k]}>
        {k === "country" ? (
          <Select name="country" autoComplete="country-name" {...common} {...describe}>
            {countries.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </Select>
        ) : (
          <TextInput name={k} placeholder={def.placeholder} {...INPUT_ATTRS[k]} {...common} {...describe} />
        )}
      </Field>
    );
  }

  const progress = Math.min(current, steps.length - 1);
  return (
    <div className="grid gap-6 lg:grid-cols-12 lg:gap-8">
      <div className="lg:col-span-12">{header}</div>

      {/* Phones and tablets: compact progress. Desktop: the full step list in a sidebar. */}
      <div className="lg:hidden">
        <p className="text-label text-fg">
          {done ? "All steps completed" : searchPending ? `Step ${progress + 1}` : `Step ${progress + 1} of ${steps.length}`}
          <span className="font-normal text-fg-secondary"> · {done ? flow.label : step.label}</span>
        </p>
        <div aria-hidden="true" className="mt-2 h-1.5 overflow-hidden rounded-pill bg-surface-soft">
          <div className="h-full rounded-pill bg-selected transition-[width] duration-slow ease-standard" style={{ width: `${((done ? steps.length : progress + 1) / steps.length) * 100}%` }} />
        </div>
      </div>
      <aside className="hidden lg:col-span-4 lg:block xl:col-span-3">
        <div className="sticky top-28 rounded-lg bg-surface-alt p-card">
          <StepIndicator orientation="vertical" label="Registration steps" steps={stepperSteps} current={current} />
        </div>
      </aside>

      <div className={cx("grid min-w-0 content-start gap-6 lg:col-span-8 xl:col-span-9", step.kind !== "find" || done || find.status !== "idle" ? "max-w-reading" : "")}>
        {done ? <IconBadge icon="check-circle" tone="success" size="lg" /> : null}
        <ScreenHeading headingRef={headingRef} title={heading.title} intro={heading.intro} />
        {body}
      </div>
    </div>
  );
}
