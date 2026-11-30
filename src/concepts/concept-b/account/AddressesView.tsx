"use client";

import { useState, type FormEvent } from "react";
import { Alert, Button, Field, Select, TextInput, describedBy } from "@/design-system";
import { useAccountStore, type SavedAddress } from "@/lib/account/store";
import { countries, DEFAULT_COUNTRY } from "@/lib/auth/registration";
import { AccountEmpty, AccountHeading, AccountPanel, PrototypeNote } from "./parts";

type Form = Omit<SavedAddress, "id" | "defaultShipping" | "defaultBilling">;
const EMPTY: Form = { firstName: "", lastName: "", organisation: "", phone: "", street: "", postalCode: "", city: "", country: DEFAULT_COUNTRY, region: "" };

const check = (a: Form): Partial<Record<keyof Form, string>> => ({
  firstName: a.firstName.trim() ? undefined : "Enter the first name.",
  lastName: a.lastName.trim() ? undefined : "Enter the last name.",
  phone: !a.phone.trim() ? "Enter a phone number." : !/^[+()\d\s-]{6,}$/.test(a.phone.trim()) ? "Enter a phone number like +46 479 100 70." : undefined,
  street: a.street.trim() ? undefined : "Enter the street address.",
  postalCode: a.postalCode.trim() ? undefined : "Enter the postal code.",
  city: a.city.trim() ? undefined : "Enter the city.",
});

function AddressForm({ initial, onSave, onCancel }: { initial?: SavedAddress; onSave: (a: Form & { id?: string }) => void; onCancel: () => void }) {
  const [v, setV] = useState<Form>(initial ?? EMPTY);
  const [errors, setErrors] = useState<Partial<Record<keyof Form, string>>>({});
  const f = (k: keyof Form, label: string, extra: { optional?: boolean; attrs?: Record<string, unknown> } = {}) => {
    const id = `addr-${k}`;
    return (
      <Field id={id} label={label} optional={extra.optional} error={errors[k]}>
        <TextInput
          id={id}
          name={k}
          required={!extra.optional}
          value={v[k]}
          onChange={(e) => setV((p) => ({ ...p, [k]: e.target.value }))}
          onBlur={() => errors[k] && setErrors((p) => ({ ...p, [k]: check(v)[k] }))}
          aria-invalid={errors[k] ? true : undefined}
          aria-describedby={describedBy(id, { error: errors[k] })}
          {...extra.attrs}
        />
      </Field>
    );
  };
  function submit(e: FormEvent) {
    e.preventDefault();
    const next = check(v);
    setErrors(next);
    const first = (Object.keys(next) as (keyof Form)[]).find((k) => next[k]);
    if (first) return document.getElementById(`addr-${first}`)?.focus();
    onSave({ ...v, id: initial?.id });
  }
  return (
    <form onSubmit={submit} noValidate className="grid gap-5">
      <div className="grid gap-5 sm:grid-cols-2">
        {f("firstName", "First name", { attrs: { autoComplete: "given-name" } })}
        {f("lastName", "Last name", { attrs: { autoComplete: "family-name" } })}
      </div>
      {f("organisation", "Company or association", { optional: true, attrs: { autoComplete: "organization" } })}
      {f("phone", "Phone", { attrs: { type: "tel", inputMode: "tel", autoComplete: "tel" } })}
      {f("street", "Street address", { attrs: { autoComplete: "street-address" } })}
      <div className="grid gap-5 sm:grid-cols-2">
        {f("postalCode", "Postal code", { attrs: { autoComplete: "postal-code" } })}
        {f("city", "City", { attrs: { autoComplete: "address-level2" } })}
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field id="addr-country" label="Country">
          <Select id="addr-country" name="country" autoComplete="country-name" value={v.country} onChange={(e) => setV((p) => ({ ...p, country: e.target.value }))}>
            {countries.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </Select>
        </Field>
        {f("region", "State / province", { optional: true, attrs: { autoComplete: "address-level1" } })}
      </div>
      <div className="flex flex-wrap gap-3">
        <Button type="submit" variant="primary">
          {initial ? "Save address" : "Add address"}
        </Button>
        <Button variant="outline" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

/** Address book: cards with edit, delete (after a confirmation) and separate default shipping and billing choices. */
export function AddressesView() {
  const { ready, addresses, saveAddress, removeAddress, setDefault } = useAccountStore();
  const [editing, setEditing] = useState<string | "new" | null>(null);
  const [confirm, setConfirm] = useState<string | null>(null);
  const [notice, setNotice] = useState("");

  const editingAddress = addresses.find((a) => a.id === editing);

  return (
    <>
      <AccountHeading
        title="Address book"
        description="Addresses you can use for delivery and billing."
        action={editing ? null : <Button variant="primary" iconStart="plus" onClick={() => (setEditing("new"), setNotice(""))}>Add address</Button>}
      />
      <div aria-live="polite" className="grid gap-4">
        {notice ? <Alert tone="success">{notice}</Alert> : null}
      </div>

      {editing ? (
        <AccountPanel id="addr-form" title={editing === "new" ? "Add address" : "Edit address"}>
          <AddressForm
            initial={editingAddress}
            onCancel={() => setEditing(null)}
            onSave={(a) => {
              saveAddress(a);
              setNotice(editing === "new" ? "Address added." : "Address saved.");
              setEditing(null);
            }}
          />
        </AccountPanel>
      ) : !ready ? null : addresses.length === 0 ? (
        <AccountEmpty icon="pin" title="No saved addresses yet" body="Add an address to use it for delivery and billing." action={<Button variant="primary" onClick={() => setEditing("new")}>Add address</Button>} />
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {addresses.map((a) => (
            <li key={a.id} className="grid content-between gap-4 rounded-lg border border-line bg-surface p-4">
              <div>
                <div className="mb-2 flex flex-wrap items-center gap-2">
                  {a.defaultShipping ? <span className="rounded-full bg-surface-soft px-3 py-1 text-caption font-semibold">Default shipping</span> : null}
                  {a.defaultBilling ? <span className="rounded-full bg-surface-soft px-3 py-1 text-caption font-semibold">Default billing</span> : null}
                </div>
                <address className="not-italic text-body-sm text-fg-secondary [overflow-wrap:anywhere]">
                  <span className="block text-body font-semibold text-fg">
                    {a.firstName} {a.lastName}
                  </span>
                  {a.organisation ? <span className="block">{a.organisation}</span> : null}
                  <span className="block">{a.street}</span>
                  <span className="block">
                    {a.postalCode} {a.city}
                    {a.region ? `, ${a.region}` : ""}
                  </span>
                  <span className="block">{a.country}</span>
                  <span className="ds-numeric block">{a.phone}</span>
                </address>
              </div>
              {confirm === a.id ? (
                <div role="alert" className="grid gap-3 rounded-md bg-status-error-surface p-3 text-body-sm">
                  <p className="font-semibold text-status-error">Delete this address? This can&apos;t be undone.</p>
                  <div className="flex gap-3">
                    <Button variant="destructive" size="sm" onClick={() => (removeAddress(a.id), setConfirm(null), setNotice("Address deleted."))}>
                      Delete
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => setConfirm(null)}>
                      Keep
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-line pt-3">
                  <Button variant="text" size="sm" iconStart="pen" onClick={() => (setEditing(a.id), setNotice(""))}>
                    Edit<span className="sr-only"> address for {a.firstName} {a.lastName}</span>
                  </Button>
                  <Button variant="text" size="sm" iconStart="trash" onClick={() => setConfirm(a.id)}>
                    Delete<span className="sr-only"> address for {a.firstName} {a.lastName}</span>
                  </Button>
                  {!a.defaultShipping ? (
                    <Button variant="text" size="sm" onClick={() => (setDefault(a.id, "shipping"), setNotice("Default shipping address changed."))}>
                      Set as default shipping
                    </Button>
                  ) : null}
                  {!a.defaultBilling ? (
                    <Button variant="text" size="sm" onClick={() => (setDefault(a.id, "billing"), setNotice("Default billing address changed."))}>
                      Set as default billing
                    </Button>
                  ) : null}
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
