"use client";

import { useState, type ReactNode } from "react";
import { Alert, Badge, Button, Checkbox, Dialog, Field, Select, TextInput, describedBy } from "@/design-system";
import { useAccountStore, type SavedAddress } from "@/lib/account/store";
import { countries, DEFAULT_COUNTRY } from "@/lib/auth/registration";
import { AccountEmpty, AccountHeading, PrototypeNote } from "./parts";

type Form = Omit<SavedAddress, "id" | "defaultShipping" | "defaultBilling">;
export type Saved = Form & { id?: string; makeDefaultShipping?: boolean; makeDefaultBilling?: boolean };
const EMPTY: Form = { firstName: "", lastName: "", organisation: "", phone: "", street: "", street2: "", postalCode: "", city: "", country: DEFAULT_COUNTRY, region: "", billingEmail: "", vatNumber: "" };

const check = (a: Form): Partial<Record<keyof Form, string>> => ({
  firstName: a.firstName.trim() ? undefined : "Enter the first name.",
  lastName: a.lastName.trim() ? undefined : "Enter the last name.",
  street: a.street.trim() ? undefined : "Enter the street address.",
  city: a.city.trim() ? undefined : "Enter the city.",
  postalCode: a.postalCode.trim() ? undefined : "Enter the postal code.",
  phone: !a.phone.trim() ? "Enter a phone number." : !/^[+()\d\s-]{6,}$/.test(a.phone.trim()) ? "Enter a phone number like +46 479 100 70." : undefined,
  billingEmail: a.billingEmail?.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(a.billingEmail.trim()) ? "Enter an email address like name@example.se." : undefined,
});

const ORDER: (keyof Form)[] = ["firstName", "lastName", "street", "street2", "city", "postalCode", "region", "country", "organisation", "phone", "billingEmail", "vatNumber"];

/**
 * Add or edit an address in a dialog, with the fields of the client's current form: name, two street lines, city, postal code,
 * state/province, country, company, phone, billing email, VAT number, and the two default choices.
 */
export function AddressDialog({ initial, trigger, onSave }: { initial?: SavedAddress; trigger: (open: () => void) => ReactNode; onSave: (a: Saved) => void }) {
  const [v, setV] = useState<Form>(EMPTY);
  const [defaults, setDefaults] = useState({ shipping: false, billing: false });
  const [errors, setErrors] = useState<Partial<Record<keyof Form, string>>>({});
  const key = initial?.id ?? "new";

  function reset() {
    setV(initial ? { ...EMPTY, ...initial } : EMPTY);
    setDefaults({ shipping: !!initial?.defaultShipping, billing: !!initial?.defaultBilling });
    setErrors({});
  }

  const f = (k: keyof Form, label: string, extra: { optional?: boolean; attrs?: Record<string, unknown> } = {}) => {
    const id = `addr-${key}-${k}`;
    return (
      <Field id={id} label={label} optional={extra.optional} error={errors[k]}>
        <TextInput
          id={id}
          name={k}
          required={!extra.optional}
          value={v[k] ?? ""}
          onChange={(e) => setV((p) => ({ ...p, [k]: e.target.value }))}
          onBlur={() => errors[k] && setErrors((p) => ({ ...p, [k]: check(v)[k] }))}
          aria-invalid={errors[k] ? true : undefined}
          aria-describedby={describedBy(id, { error: errors[k] })}
          {...extra.attrs}
        />
      </Field>
    );
  };

  return (
    <Dialog
      title={initial ? "Edit address" : "Add new address"}
      size="xl"
      trigger={(open) => trigger(() => (reset(), open()))}
      footer={(close) => (
        <>
          <Button variant="outline" onClick={close}>
            Close
          </Button>
          <Button
            variant="primary"
            onClick={() => {
              const next = check(v);
              setErrors(next);
              const first = ORDER.find((k) => next[k]);
              if (first) return document.getElementById(`addr-${key}-${first}`)?.focus();
              onSave({ ...v, id: initial?.id, makeDefaultShipping: defaults.shipping, makeDefaultBilling: defaults.billing });
              close();
            }}
          >
            Save
          </Button>
        </>
      )}
    >
      <div className="grid gap-5 sm:grid-cols-2">
        {f("firstName", "First name", { attrs: { autoComplete: "given-name" } })}
        {f("lastName", "Last name", { attrs: { autoComplete: "family-name" } })}
        {f("street", "Street address", { attrs: { autoComplete: "address-line1" } })}
        {f("street2", "Street address line 2", { optional: true, attrs: { autoComplete: "address-line2" } })}
        {f("city", "City", { attrs: { autoComplete: "address-level2" } })}
        {f("postalCode", "Zip/postal code", { attrs: { autoComplete: "postal-code", inputMode: "numeric" } })}
        {f("region", "State/province", { optional: true, attrs: { autoComplete: "address-level1" } })}
        <Field id={`addr-${key}-country`} label="Country">
          <Select id={`addr-${key}-country`} name="country" autoComplete="country-name" value={v.country} onChange={(e) => setV((p) => ({ ...p, country: e.target.value }))}>
            {countries.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </Select>
        </Field>
        {f("organisation", "Company", { optional: true, attrs: { autoComplete: "organization" } })}
        {f("phone", "Phone number", { attrs: { type: "tel", inputMode: "tel", autoComplete: "tel" } })}
        {f("billingEmail", "Billing email", { optional: true, attrs: { type: "email", autoComplete: "email", inputMode: "email" } })}
        {f("vatNumber", "VAT number", { optional: true, attrs: { autoCapitalize: "characters" } })}
        <Checkbox
          id={`addr-${key}-billing`}
          checked={defaults.billing}
          disabled={!!initial?.defaultBilling}
          onChange={(e) => setDefaults((d) => ({ ...d, billing: e.target.checked }))}
          label="Use as my default billing address"
          description={initial?.defaultBilling ? "To change it, make another address the default." : undefined}
        />
        <Checkbox
          id={`addr-${key}-shipping`}
          checked={defaults.shipping}
          disabled={!!initial?.defaultShipping}
          onChange={(e) => setDefaults((d) => ({ ...d, shipping: e.target.checked }))}
          label="Use as my default shipping address"
          description={initial?.defaultShipping ? "To change it, make another address the default." : undefined}
        />
      </div>
    </Dialog>
  );
}

/** Address book: cards with Billing and Shipping defaults marked, edit in a dialog, delete after a confirmation. */
export function AddressesView() {
  const { ready, addresses, saveAddress, removeAddress, setDefault } = useAccountStore();
  const [confirm, setConfirm] = useState<string | null>(null);
  const [notice, setNotice] = useState("");

  const save = (a: Saved) => {
    saveAddress(a);
    setNotice(a.id ? "Address saved." : "Address added.");
  };

  const addButton = (variant: "primary" | "outline") => <AddressDialog onSave={save} trigger={(open) => <Button variant={variant} iconStart="plus" onClick={() => (setNotice(""), open())}>Add address</Button>} />;

  return (
    <>
      <AccountHeading title="Address book" action={addresses.length ? addButton("outline") : null} />
      <div aria-live="polite" className="mb-4 empty:hidden">
        {notice ? <Alert tone="success">{notice}</Alert> : null}
      </div>

      {!ready ? null : addresses.length === 0 ? (
        <AccountEmpty icon="pin" title="No saved addresses yet" body="Add an address to use it for delivery and billing." action={addButton("primary")} />
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {addresses.map((a) => (
            <li key={a.id} className="grid content-between gap-4 rounded-lg border border-line bg-surface p-4 sm:p-5">
              <div>
                <div className="mb-2 flex flex-wrap items-start justify-between gap-2">
                  <p className="text-body font-semibold [overflow-wrap:anywhere]">
                    {a.firstName} {a.lastName}
                  </p>
                  {a.defaultBilling || a.defaultShipping ? (
                    <span className="flex flex-wrap gap-1.5">
                      {a.defaultBilling ? <Badge>Billing</Badge> : null}
                      {a.defaultShipping ? <Badge>Shipping</Badge> : null}
                    </span>
                  ) : null}
                </div>
                <address className="grid gap-0.5 not-italic text-body-sm text-fg-secondary [overflow-wrap:anywhere]">
                  {a.organisation ? <span>{a.organisation}</span> : null}
                  <span>
                    {a.street}
                    {a.street2 ? `, ${a.street2}` : ""}
                  </span>
                  <span>
                    {a.postalCode} {a.city}
                    {a.region ? `, ${a.region}` : ""}, {a.country}
                  </span>
                  <span className="ds-numeric">Phone: {a.phone}</span>
                  {a.billingEmail ? <span>Billing email: {a.billingEmail}</span> : null}
                  {a.vatNumber ? <span className="ds-numeric">VAT number: {a.vatNumber}</span> : null}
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
                <div className="flex flex-wrap items-center gap-x-5 gap-y-1 border-t border-line pt-3">
                  <AddressDialog
                    initial={a}
                    onSave={save}
                    trigger={(open) => (
                      <Button variant="text" size="sm" iconStart="pen" onClick={() => (setNotice(""), open())}>
                        Edit<span className="sr-only"> address for {a.firstName} {a.lastName}</span>
                      </Button>
                    )}
                  />
                  <Button variant="text" size="sm" iconStart="trash" onClick={() => setConfirm(a.id)}>
                    Delete<span className="sr-only"> address for {a.firstName} {a.lastName}</span>
                  </Button>
                  {!a.defaultShipping || !a.defaultBilling ? (
                    <Button variant="text" size="sm" iconStart="check" onClick={() => (setDefault(a.id, "shipping"), setDefault(a.id, "billing"), setNotice(`${a.firstName} ${a.lastName} is now your default address.`))}>
                      Set as default<span className="sr-only"> for billing and shipping</span>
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
