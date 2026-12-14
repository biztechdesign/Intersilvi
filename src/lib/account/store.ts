"use client";

import { useCallback, useEffect, useState } from "react";

/**
 * PROTOTYPE account store. There is no customer API in this prototype, so what a customer enters in My account is kept in
 * this browser tab only (sessionStorage), never sent anywhere. A real storefront replaces this with its customer API
 * (profile, address book, preferences, logo library) and the views do not change. See docs/ACCOUNT.md.
 */
export interface Profile {
  firstName: string;
  lastName: string;
  email: string;
}

export interface SavedAddress {
  id: string;
  firstName: string;
  lastName: string;
  organisation: string;
  phone: string;
  street: string;
  /** Second address line, e.g. an apartment or c/o. */
  street2?: string;
  postalCode: string;
  city: string;
  country: string;
  region: string;
  /** Where invoices for this address are sent, when it differs from the account email. */
  billingEmail?: string;
  vatNumber?: string;
  defaultShipping: boolean;
  defaultBilling: boolean;
}

export type LogoColourMode = "keep" | "convert";

export interface SavedLogo {
  id: string;
  name: string;
  description: string;
  parent: string;
  colourMode: LogoColourMode;
  /** Print colour id when the colours are converted (single-colour form). */
  colour?: string;
  /** Final colours, as hex, when the logo was reduced to a set number of colours in the upload flow. */
  colours?: string[];
  /** Clean-up applied before saving, e.g. "Background removed". */
  cleanup?: string[];
  /** Object URL: valid for this page session only, so logos are not written to storage. */
  previewUrl?: string;
  addedAt: string;
}

/**
 * People who order on behalf of a company or association account. ASSUMPTION to confirm with the client: the role and
 * address-role lists below stand in for the backend's "Custom role" and "Address role" options.
 */
export const SUB_ROLES = [
  { id: "buyer", name: "Buyer", description: "Can place orders and see their own orders." },
  { id: "designer", name: "Designer", description: "Can design and save rosettes, but not order." },
  { id: "viewer", name: "Viewer", description: "Can browse products and prices." },
] as const;
export const ADDRESS_ROLES = [
  { id: "all", name: "All account addresses", description: "Can use every address in the address book." },
  { id: "shipping", name: "Shipping addresses only", description: "Invoices always go to the account's billing address." },
  { id: "own", name: "Own addresses only", description: "Adds and uses their own addresses." },
] as const;
export type SubRole = (typeof SUB_ROLES)[number]["id"];
export type AddressRole = (typeof ADDRESS_ROLES)[number]["id"];

export interface SubAccount {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: SubRole;
  addressRole: AddressRole;
  active: boolean;
  /** "invited" until the person accepts the invitation sent to an existing customer account. */
  status: "active" | "invited";
}

interface Persisted {
  profile: Profile;
  addresses: SavedAddress[];
  subscribed: boolean;
  subaccounts: SubAccount[];
}

const KEY = "silvi-prototype-account";
const EVENT = "silvi-account-change";
const EMPTY: Persisted = { profile: { firstName: "", lastName: "", email: "" }, addresses: [], subscribed: false, subaccounts: [] };

/** PROTOTYPE first visit: a filled account (sample people and addresses), so every tab can be reviewed with content. */
const SAMPLE: Persisted = {
  profile: { firstName: "Lena", lastName: "Nilsson", email: "lena.nilsson@example.se" },
  subscribed: false,
  subaccounts: [
    { id: "sub-1", firstName: "Maja", lastName: "Lindqvist", email: "maja.lindqvist@example.se", role: "buyer", addressRole: "shipping", active: true, status: "active" },
    { id: "sub-2", firstName: "Oskar", lastName: "Berg", email: "oskar.berg@example.se", role: "designer", addressRole: "all", active: false, status: "active" },
    { id: "sub-3", firstName: "", lastName: "", email: "kansliet@example.se", role: "buyer", addressRole: "all", active: true, status: "invited" },
  ],
  addresses: [
    { id: "addr-1", firstName: "Lena", lastName: "Nilsson", organisation: "Osby Ridklubb", phone: "+46 70 123 45 67", street: "Stallvägen 4", postalCode: "283 50", city: "Osby", country: "Sweden", region: "Skåne län", billingEmail: "kassor@osbyridklubb.example.se", vatNumber: "SE802468135701", defaultShipping: true, defaultBilling: true },
    { id: "addr-2", firstName: "Erik", lastName: "Johansson", organisation: "", phone: "+46 73 555 21 08", street: "Avenyn 21", postalCode: "411 36", city: "Göteborg", country: "Sweden", region: "Västra Götalands län", defaultShipping: false, defaultBilling: false },
    { id: "addr-3", firstName: "Anna", lastName: "Svensson", organisation: "", phone: "+46 76 234 89 54", street: "Storgatan 12", street2: "Apt 1102", postalCode: "111 51", city: "Stockholm", country: "Sweden", region: "Stockholms län", defaultShipping: false, defaultBilling: false },
  ],
};

/** Simple sample artwork as SVG data URLs, so the logo library has content without shipping client files. */
const svgLogo = (body: string) => `data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 0 120 120">${body}</svg>`)}`;
const SAMPLE_LOGOS: SavedLogo[] = [
  { id: "logo-s1", name: "osby-ridklubb.png", description: "Osby Ridklubb horseshoe", parent: "Osby Ridklubb", colourMode: "convert", colour: "gold", colours: ["#FFD700"], previewUrl: svgLogo(`<path d="M32 104V58a28 28 0 0 1 56 0v46" fill="none" stroke="#FFD700" stroke-width="18" stroke-linecap="round"/>`), addedAt: "2026-11-02T10:00:00.000Z" },
  { id: "logo-s2", name: "club-crest.svg", description: "Club crest, two colours", parent: "Osby Ridklubb", colourMode: "keep", colours: ["#16244F", "#F2C230"], previewUrl: svgLogo(`<path d="M60 10l40 14v30c0 28-18 46-40 56C38 100 20 82 20 54V24z" fill="#16244F"/><path d="M60 30l6 14h15l-12 9 5 15-14-9-14 9 5-15-12-9h15z" fill="#F2C230"/>`), addedAt: "2026-10-18T10:00:00.000Z" },
  { id: "logo-s3", name: "trophy.png", description: "Trophy", parent: "Lena Nilsson", colourMode: "keep", previewUrl: svgLogo(`<path d="M38 18h44v18c0 18-10 30-22 32-12-2-22-14-22-32z" fill="#C9A14A"/><path d="M38 26H24c0 14 8 22 18 24M82 26h14c0 14-8 22-18 24" fill="none" stroke="#C9A14A" stroke-width="5"/><rect x="54" y="68" width="12" height="18" fill="#8D6B2E"/><rect x="40" y="86" width="40" height="12" rx="2" fill="#5A4520"/>`), addedAt: "2026-09-30T10:00:00.000Z" },
  { id: "logo-s4", name: "elin-script.png", description: "Elin, script lettering", parent: "Lena Nilsson", colourMode: "keep", colours: ["#E04F8A"], previewUrl: svgLogo(`<text x="60" y="74" text-anchor="middle" font-family="Georgia, serif" font-style="italic" font-size="44" fill="#E04F8A">Elin</text>`), addedAt: "2026-09-12T10:00:00.000Z" },
];

let logos: SavedLogo[] = SAMPLE_LOGOS;

function read(): Persisted {
  try {
    const raw = window.sessionStorage.getItem(KEY);
    return raw ? { ...EMPTY, ...(JSON.parse(raw) as Partial<Persisted>) } : SAMPLE;
  } catch {
    return EMPTY;
  }
}

function write(next: Persisted) {
  try {
    window.sessionStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* Storage unavailable: the change lasts until the page is left. */
  }
  window.dispatchEvent(new Event(EVENT));
}

export function useAccountStore() {
  const [state, setState] = useState<Persisted>(EMPTY);
  const [logoList, setLogoList] = useState<SavedLogo[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const sync = () => {
      setState(read());
      setLogoList(logos);
    };
    sync();
    setReady(true);
    window.addEventListener(EVENT, sync);
    return () => window.removeEventListener(EVENT, sync);
  }, []);

  const saveProfile = useCallback((profile: Profile) => write({ ...read(), profile }), []);
  const setSubscribed = useCallback((subscribed: boolean) => write({ ...read(), subscribed }), []);

  /**
   * Adds or replaces an address. The first address becomes the default for both shipping and billing. Asking for a default
   * makes this address the default and clears it on the others; a default is never removed here (choose another one instead).
   */
  const saveAddress = useCallback((a: Omit<SavedAddress, "id" | "defaultShipping" | "defaultBilling"> & { id?: string; makeDefaultShipping?: boolean; makeDefaultBilling?: boolean }) => {
    const { makeDefaultShipping, makeDefaultBilling, ...fields } = a;
    const cur = read();
    const existing = fields.id ? cur.addresses.find((x) => x.id === fields.id) : undefined;
    const first = cur.addresses.length === 0;
    const entry: SavedAddress = {
      ...fields,
      id: fields.id ?? `addr-${Date.now()}`,
      defaultShipping: !!makeDefaultShipping || (existing?.defaultShipping ?? first),
      defaultBilling: !!makeDefaultBilling || (existing?.defaultBilling ?? first),
    };
    const others = cur.addresses.map((x) => ({ ...x, defaultShipping: entry.defaultShipping ? false : x.defaultShipping, defaultBilling: entry.defaultBilling ? false : x.defaultBilling }));
    write({ ...cur, addresses: existing ? others.map((x) => (x.id === entry.id ? entry : x)) : [...others, entry] });
  }, []);

  const removeAddress = useCallback((id: string) => {
    const cur = read();
    const gone = cur.addresses.find((a) => a.id === id);
    let rest = cur.addresses.filter((a) => a.id !== id);
    /* A removed default hands the role to the first remaining address, so there is always a default. */
    if (gone?.defaultShipping && rest[0]) rest = rest.map((a, i) => (i === 0 ? { ...a, defaultShipping: true } : a));
    if (gone?.defaultBilling && rest[0]) rest = rest.map((a, i) => (i === 0 ? { ...a, defaultBilling: true } : a));
    write({ ...cur, addresses: rest });
  }, []);

  const setDefault = useCallback((id: string, kind: "shipping" | "billing") => {
    const cur = read();
    write({ ...cur, addresses: cur.addresses.map((a) => (kind === "shipping" ? { ...a, defaultShipping: a.id === id } : { ...a, defaultBilling: a.id === id })) });
  }, []);

  const addLogo = useCallback((logo: Omit<SavedLogo, "id" | "addedAt">): SavedLogo => {
    const entry: SavedLogo = { ...logo, id: `logo-${Date.now()}`, addedAt: new Date().toISOString() };
    logos = [entry, ...logos];
    window.dispatchEvent(new Event(EVENT));
    return entry;
  }, []);

  const removeLogo = useCallback((id: string) => {
    const gone = logos.find((l) => l.id === id);
    if (gone?.previewUrl?.startsWith("blob:")) URL.revokeObjectURL(gone.previewUrl);
    logos = logos.filter((l) => l.id !== id);
    window.dispatchEvent(new Event(EVENT));
  }, []);

  /* Subaccounts. Passwords are never stored: the prototype only checks them. */
  const saveSubaccount = useCallback((sub: Omit<SubAccount, "id"> & { id?: string }) => {
    const cur = read();
    const entry: SubAccount = { ...sub, id: sub.id ?? `sub-${Date.now()}` };
    write({ ...cur, subaccounts: sub.id ? cur.subaccounts.map((x) => (x.id === sub.id ? entry : x)) : [...cur.subaccounts, entry] });
  }, []);
  const removeSubaccount = useCallback((id: string) => {
    const cur = read();
    write({ ...cur, subaccounts: cur.subaccounts.filter((x) => x.id !== id) });
  }, []);

  return { ready, profile: state.profile, addresses: state.addresses, subscribed: state.subscribed, subaccounts: state.subaccounts, logos: logoList, saveProfile, setSubscribed, saveAddress, removeAddress, setDefault, addLogo, removeLogo, saveSubaccount, removeSubaccount };
}
