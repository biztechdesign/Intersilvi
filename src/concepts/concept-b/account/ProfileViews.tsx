"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Alert, Button, Checkbox, Field, TextInput, describedBy } from "@/design-system";
import { useAccountStore, type Profile } from "@/lib/account/store";
import { PASSWORD_MIN_LENGTH } from "@/lib/auth/config";
import { emailError, passwordRuleError } from "@/lib/auth/validate";
import { PasswordField } from "../components/auth/PasswordField";
import { AccountHeading, AccountPanel, PrototypeNote } from "./parts";

type Errors = Partial<Record<keyof Profile, string>>;

/** Account information: personal details, then password in its own form. */
export function InformationView() {
  const { ready, profile, saveProfile } = useAccountStore();
  const [v, setV] = useState<Profile>({ firstName: "", lastName: "", email: "" });
  const [errors, setErrors] = useState<Errors>({});
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (ready) setV(profile);
  }, [ready]); // eslint-disable-line react-hooks/exhaustive-deps

  const check = (p: Profile): Errors => ({
    firstName: p.firstName.trim() ? undefined : "Enter your first name.",
    lastName: p.lastName.trim() ? undefined : "Enter your last name.",
    email: emailError(p.email),
  });

  function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    const next = check(v);
    setErrors(next);
    setSaved(false);
    const first = (Object.keys(next) as (keyof Profile)[]).find((k) => next[k]);
    if (first) return document.getElementById(`acc-${first}`)?.focus();
    if (v.firstName === profile.firstName && v.lastName === profile.lastName && v.email === profile.email) return setSaved(true);
    setBusy(true);
    saveProfile({ firstName: v.firstName.trim(), lastName: v.lastName.trim(), email: v.email.trim() });
    setBusy(false);
    setSaved(true);
  }

  const input = (k: keyof Profile, label: string, attrs: Record<string, unknown> = {}) => (
    <Field id={`acc-${k}`} label={label} error={errors[k]}>
      <TextInput
        id={`acc-${k}`}
        name={k}
        required
        value={v[k]}
        onChange={(e) => (setV((p) => ({ ...p, [k]: e.target.value })), setSaved(false))}
        onBlur={() => errors[k] && setErrors((p) => ({ ...p, [k]: check(v)[k] }))}
        aria-invalid={errors[k] ? true : undefined}
        aria-describedby={describedBy(`acc-${k}`, { error: errors[k] })}
        {...attrs}
      />
    </Field>
  );

  return (
    <>
      <AccountHeading title="Account information" description="Keep your name and email address up to date." />
      <div className="grid gap-6">
        <AccountPanel id="acc-personal" title="Personal information">
          <form onSubmit={submit} noValidate className="grid gap-5">
            <div className="grid gap-5 sm:grid-cols-2">
              {input("firstName", "First name", { autoComplete: "given-name" })}
              {input("lastName", "Last name", { autoComplete: "family-name" })}
            </div>
            {input("email", "Email address", { type: "email", inputMode: "email", autoComplete: "email", autoCapitalize: "none", spellCheck: false })}
            <div aria-live="polite">{saved ? <Alert tone="success">Your details have been saved.</Alert> : null}</div>
            <div>
              <Button type="submit" variant="primary" loading={busy}>
                Save changes
              </Button>
            </div>
          </form>
        </AccountPanel>
        <PasswordPanel />
      </div>
      <PrototypeNote />
    </>
  );
}

/** Change password. The backend is not connected, so the form validates and then says so honestly. */
function PasswordPanel() {
  const [cur, setCur] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState<{ cur?: string; next?: string; confirm?: string }>({});
  const [result, setResult] = useState(false);

  function submit(e: FormEvent) {
    e.preventDefault();
    setResult(false);
    const found = {
      cur: cur ? undefined : "Enter your current password.",
      next: passwordRuleError(next),
      confirm: !confirm ? "Confirm your new password." : confirm !== next ? "The passwords don't match." : undefined,
    };
    setErrors(found);
    const first = (["cur", "next", "confirm"] as const).find((k) => found[k]);
    if (first) return document.getElementById(`pw-${first}`)?.focus();
    setResult(true);
  }

  return (
    <AccountPanel id="acc-password" title="Password" description="Choose a new password for signing in.">
      <form onSubmit={submit} noValidate className="grid gap-5">
        <PasswordField id="pw-cur" name="currentPassword" label="Current password" autoComplete="current-password" value={cur} onChange={(e) => setCur(e.target.value)} error={errors.cur} />
        <div className="grid gap-5 sm:grid-cols-2">
          <PasswordField id="pw-next" name="newPassword" label="New password" autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} error={errors.next} help={`Use at least ${PASSWORD_MIN_LENGTH} characters.`} />
          <PasswordField id="pw-confirm" name="confirmPassword" label="Confirm new password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} error={errors.confirm} />
        </div>
        {result ? (
          <Alert tone="info" title="Password changes aren't connected yet">
            Your password was not changed. This will work once the customer account service is connected.
          </Alert>
        ) : null}
        <div>
          <Button type="submit" variant="outline">
            Change password
          </Button>
        </div>
      </form>
    </AccountPanel>
  );
}

/** Email preferences: one marketing choice, kept apart from essential order emails. */
export function SubscriptionView() {
  const { ready, subscribed, setSubscribed } = useAccountStore();
  const [value, setValue] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (ready) setValue(subscribed);
  }, [ready]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <>
      <AccountHeading title="Email preferences" description="Choose whether you would like to hear from us." />
      <AccountPanel id="acc-prefs" title="News and inspiration">
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            setSubscribed(value);
            setSaved(true);
          }}
          className="grid gap-5"
        >
          <Checkbox
            id="acc-subscribe"
            name="subscribe"
            checked={value}
            onChange={(e) => (setValue(e.target.checked), setSaved(false))}
            label="Send me news, colour inspiration and product updates from Inter Silvi"
            description="Occasional emails. You can change this at any time. You will still receive emails about your orders."
          />
          <div aria-live="polite">{saved ? <Alert tone="success">Your preferences have been saved.</Alert> : null}</div>
          <div>
            <Button type="submit" variant="primary">
              Save preferences
            </Button>
          </div>
        </form>
      </AccountPanel>
      <PrototypeNote />
    </>
  );
}
