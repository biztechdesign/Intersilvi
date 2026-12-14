"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { Alert, Badge, Button, ButtonLink, Checkbox, Dialog, Field, Select, TextInput, Toggle, describedBy } from "@/design-system";
import { ADDRESS_ROLES, SUB_ROLES, useAccountStore, type AddressRole, type SubAccount, type SubRole } from "@/lib/account/store";
import { emailError, passwordRuleError } from "@/lib/auth/validate";
import { BASE } from "../base";
import { PasswordField } from "../components/auth/PasswordField";
import { AccountEmpty, AccountHeading, AccountPanel, PrototypeNote } from "./parts";

const roleName = (id: SubRole) => SUB_ROLES.find((r) => r.id === id)!.name;
const addressRoleName = (id: AddressRole) => ADDRESS_ROLES.find((r) => r.id === id)!.name;
const nameOf = (s: SubAccount) => [s.firstName, s.lastName].filter(Boolean).join(" ");

function RoleSelects({ prefix, role, addressRole, onRole, onAddressRole }: { prefix: string; role: SubRole; addressRole: AddressRole; onRole: (r: SubRole) => void; onAddressRole: (r: AddressRole) => void }) {
  return (
    <>
      <Field id={`${prefix}-role`} label="Custom role">
        <Select id={`${prefix}-role`} value={role} onChange={(e) => onRole(e.target.value as SubRole)}>
          {SUB_ROLES.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name}
            </option>
          ))}
        </Select>
      </Field>
      <Field id={`${prefix}-address-role`} label="Address role">
        <Select id={`${prefix}-address-role`} value={addressRole} onChange={(e) => onAddressRole(e.target.value as AddressRole)}>
          {ADDRESS_ROLES.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name}
            </option>
          ))}
        </Select>
      </Field>
    </>
  );
}

/** Edit a subaccount's role, address role and whether it can sign in. */
function EditSubaccount({ sub, onSave }: { sub: SubAccount; onSave: (s: SubAccount) => void }) {
  const [v, setV] = useState(sub);
  return (
    <Dialog
      title={`Edit ${nameOf(sub) || sub.email}`}
      description={sub.email}
      trigger={(open) => (
        <Button variant="text" size="sm" iconStart="pen" onClick={() => (setV(sub), open())}>
          Edit<span className="sr-only"> {nameOf(sub) || sub.email}</span>
        </Button>
      )}
      footer={(close) => (
        <>
          <Button variant="outline" onClick={close}>
            Cancel
          </Button>
          <Button variant="primary" onClick={() => (onSave(v), close())}>
            Save changes
          </Button>
        </>
      )}
    >
      <div className="grid gap-5">
        <RoleSelects prefix={`edit-${sub.id}`} role={v.role} addressRole={v.addressRole} onRole={(role) => setV((p) => ({ ...p, role }))} onAddressRole={(addressRole) => setV((p) => ({ ...p, addressRole }))} />
        <Checkbox id={`edit-${sub.id}-active`} checked={v.active} onChange={(e) => setV((p) => ({ ...p, active: e.target.checked }))} label="Is active" />
      </div>
    </Dialog>
  );
}

/** Manage subaccounts: everyone who orders for this account, with role, address role and an on/off switch. */
export function ManageSubaccountsView() {
  const { ready, subaccounts, saveSubaccount, removeSubaccount } = useAccountStore();
  const [confirm, setConfirm] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const add = (
    <ButtonLink href={`${BASE}/account/find-subaccounts`} variant="outline" iconStart="plus">
      Add subaccount
    </ButtonLink>
  );
  return (
    <>
      <AccountHeading title="Manage subaccounts" action={subaccounts.length ? add : null} />
      <div aria-live="polite" className="mb-4 empty:hidden">
        {notice ? <Alert tone="success">{notice}</Alert> : null}
      </div>
      {!ready ? null : subaccounts.length === 0 ? (
        <AccountEmpty icon="groups" title="No subaccounts yet" body="Add colleagues or club members so they can order with your account's prices and addresses." action={add} />
      ) : (
        <ul className="grid gap-3">
          {subaccounts.map((s) => (
            <li key={s.id} className="grid gap-4 rounded-lg border border-line bg-surface p-4 md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
              <div className="grid min-w-0 gap-2">
                <div>
                  <p className="flex flex-wrap items-center gap-2 font-semibold [overflow-wrap:anywhere]">
                    {nameOf(s) || s.email}
                    {s.status === "invited" ? <Badge variant="info">Invitation sent</Badge> : !s.active ? <Badge>Inactive</Badge> : null}
                  </p>
                  {nameOf(s) ? <p className="text-body-sm text-fg-secondary [overflow-wrap:anywhere]">{s.email}</p> : null}
                </div>
                <dl className="flex flex-wrap gap-x-6 gap-y-1 text-body-sm">
                  <div className="flex gap-1.5">
                    <dt className="text-fg-secondary">Custom role:</dt>
                    <dd className="font-semibold">{roleName(s.role)}</dd>
                  </div>
                  <div className="flex gap-1.5">
                    <dt className="text-fg-secondary">Address role:</dt>
                    <dd className="font-semibold">{addressRoleName(s.addressRole)}</dd>
                  </div>
                </dl>
              </div>
              {confirm === s.id ? (
                <div role="alert" className="flex flex-wrap items-center gap-2 rounded-md bg-status-error-surface p-3 text-body-sm md:col-span-2">
                  <span className="font-semibold text-status-error">Remove {nameOf(s) || s.email}? They can no longer order for this account.</span>
                  <Button variant="destructive" size="sm" onClick={() => (removeSubaccount(s.id), setConfirm(null), setNotice("Subaccount removed."))}>
                    Remove
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => setConfirm(null)}>
                    Keep
                  </Button>
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-line pt-3 md:border-0 md:pt-0">
                  {s.status === "active" ? (
                    <Toggle
                      id={`sub-${s.id}-active`}
                      checked={s.active}
                      onChange={(e) => (saveSubaccount({ ...s, active: e.target.checked }), setNotice(`${nameOf(s)} is now ${e.target.checked ? "active" : "inactive"}.`))}
                      label="Active"
                      className="!justify-start !gap-3"
                    />
                  ) : null}
                  <EditSubaccount sub={s} onSave={(next) => (saveSubaccount(next), setNotice("Subaccount saved."))} />
                  <Button variant="text" size="sm" iconStart="trash" onClick={() => setConfirm(s.id)}>
                    Remove<span className="sr-only"> {nameOf(s) || s.email}</span>
                  </Button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      <PrototypeNote />
    </>
  );
}

type NewSub = { firstName: string; lastName: string; email: string; password: string; confirm: string; role: SubRole; addressRole: AddressRole; active: boolean };
const BLANK: NewSub = { firstName: "", lastName: "", email: "", password: "", confirm: "", role: "buyer", addressRole: "all", active: true };
type Errors = Partial<Record<keyof NewSub, string>>;
const FIELD_ORDER: (keyof NewSub)[] = ["firstName", "lastName", "email", "password", "confirm"];

/** Find subaccounts: invite someone who already has a customer account, or create a new subaccount. */
export function FindSubaccountsView() {
  const { subaccounts, saveSubaccount } = useAccountStore();
  const [invite, setInvite] = useState("");
  const [inviteError, setInviteError] = useState<string>();
  const [inviteDone, setInviteDone] = useState("");
  const [v, setV] = useState<NewSub>(BLANK);
  const [errors, setErrors] = useState<Errors>({});
  const [created, setCreated] = useState("");

  const taken = (email: string) => subaccounts.some((s) => s.email.toLowerCase() === email.trim().toLowerCase());

  function sendInvite(e: FormEvent) {
    e.preventDefault();
    const err = emailError(invite)?.replace("your", "their") ?? (taken(invite) ? "This person is already a subaccount." : undefined);
    setInviteError(err);
    setInviteDone("");
    if (err) return document.getElementById("invite-email")?.focus();
    saveSubaccount({ firstName: "", lastName: "", email: invite.trim(), role: "buyer", addressRole: "all", active: true, status: "invited" });
    setInviteDone(invite.trim());
    setInvite("");
  }

  const check = (x: NewSub): Errors => ({
    firstName: x.firstName.trim() ? undefined : "Enter the first name.",
    lastName: x.lastName.trim() ? undefined : "Enter the last name.",
    email: emailError(x.email)?.replace("your", "their") ?? (taken(x.email) ? "This email already belongs to a subaccount." : undefined),
    password: passwordRuleError(x.password),
    confirm: !x.confirm ? "Confirm the password." : x.confirm !== x.password ? "The passwords don't match." : undefined,
  });

  function create(e: FormEvent) {
    e.preventDefault();
    const next = check(v);
    setErrors(next);
    setCreated("");
    const first = FIELD_ORDER.find((k) => next[k]);
    if (first) return document.getElementById(`sub-${first}`)?.focus();
    saveSubaccount({ firstName: v.firstName.trim(), lastName: v.lastName.trim(), email: v.email.trim(), role: v.role, addressRole: v.addressRole, active: v.active, status: "active" });
    setCreated(`${v.firstName.trim()} ${v.lastName.trim()}`);
    setV(BLANK);
  }

  const text = (k: "firstName" | "lastName" | "email", label: string, attrs: Record<string, unknown>) => (
    <Field id={`sub-${k}`} label={label} error={errors[k]}>
      <TextInput
        id={`sub-${k}`}
        required
        value={v[k]}
        onChange={(e) => setV((p) => ({ ...p, [k]: e.target.value }))}
        aria-invalid={errors[k] ? true : undefined}
        aria-describedby={describedBy(`sub-${k}`, { error: errors[k] })}
        {...attrs}
      />
    </Field>
  );

  const done = (
    <Link href={`${BASE}/account/manage-subaccounts`} className="font-semibold text-fg-link">
      Manage subaccounts
    </Link>
  );

  return (
    <>
      <AccountHeading title="Find subaccounts" />
      <div className="grid gap-6">
        <AccountPanel id="sub-invite" title="Add subaccount by email">
          <form noValidate onSubmit={sendInvite} className="grid gap-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
              <Field id="invite-email" label="Email" error={inviteError} className="min-w-0 flex-1">
                <TextInput
                  id="invite-email"
                  type="email"
                  inputMode="email"
                  autoComplete="off"
                  value={invite}
                  onChange={(e) => setInvite(e.target.value)}
                  aria-invalid={inviteError ? true : undefined}
                  aria-describedby={describedBy("invite-email", { error: inviteError })}
                />
              </Field>
              <Button type="submit" variant="primary" className="sm:mt-7">
                Add
              </Button>
            </div>
            <div aria-live="polite" className="empty:hidden">
              {inviteDone ? (
                <Alert tone="success" title="Invitation sent">
                  {inviteDone} shows as &quot;Invitation sent&quot; until they accept. {done}
                </Alert>
              ) : null}
            </div>
          </form>
        </AccountPanel>

        <AccountPanel id="sub-create" title="Create subaccounts">
          <form noValidate onSubmit={create} className="grid gap-6">
            <div className="grid gap-6 md:grid-cols-2">
              <fieldset className="grid content-start gap-5">
                <legend className="mb-1 w-full border-b border-line pb-2 text-h6 text-fg">Subaccount information</legend>
                {text("firstName", "First name", { autoComplete: "off" })}
                {text("lastName", "Last name", { autoComplete: "off" })}
                {text("email", "Email", { type: "email", inputMode: "email", autoComplete: "off" })}
                <Checkbox id="sub-active" checked={v.active} onChange={(e) => setV((p) => ({ ...p, active: e.target.checked }))} label="Is active" />
              </fieldset>
              <fieldset className="grid content-start gap-5">
                <legend className="mb-1 w-full border-b border-line pb-2 text-h6 text-fg">Password</legend>
                <PasswordField id="sub-password" label="Password" autoComplete="new-password" value={v.password} onChange={(e) => setV((p) => ({ ...p, password: e.target.value }))} error={errors.password} />
                <PasswordField id="sub-confirm" label="Confirm password" autoComplete="new-password" value={v.confirm} onChange={(e) => setV((p) => ({ ...p, confirm: e.target.value }))} error={errors.confirm} />
                <RoleSelects prefix="sub" role={v.role} addressRole={v.addressRole} onRole={(role) => setV((p) => ({ ...p, role }))} onAddressRole={(addressRole) => setV((p) => ({ ...p, addressRole }))} />
              </fieldset>
            </div>
            <div aria-live="polite" className="empty:hidden">
              {created ? (
                <Alert tone="success" title="Subaccount created">
                  {created} can now sign in. {done}
                </Alert>
              ) : null}
            </div>
            <div className="border-t border-line pt-5">
              <Button type="submit" variant="primary">
                Save
              </Button>
            </div>
          </form>
        </AccountPanel>
      </div>
      <PrototypeNote />
    </>
  );
}
