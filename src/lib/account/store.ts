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
  postalCode: string;
  city: string;
  country: string;
  region: string;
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

interface Persisted {
  profile: Profile;
  addresses: SavedAddress[];
  subscribed: boolean;
}

const KEY = "silvi-prototype-account";
const EVENT = "silvi-account-change";
const EMPTY: Persisted = { profile: { firstName: "", lastName: "", email: "" }, addresses: [], subscribed: false };

let logos: SavedLogo[] = [];

function read(): Persisted {
  try {
    const raw = window.sessionStorage.getItem(KEY);
    return raw ? { ...EMPTY, ...(JSON.parse(raw) as Partial<Persisted>) } : EMPTY;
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

  /** Adds or replaces an address. The first address becomes the default for both shipping and billing. */
  const saveAddress = useCallback((a: Omit<SavedAddress, "id" | "defaultShipping" | "defaultBilling"> & { id?: string }) => {
    const cur = read();
    const existing = a.id ? cur.addresses.find((x) => x.id === a.id) : undefined;
    const first = cur.addresses.length === 0;
    const entry: SavedAddress = { ...a, id: a.id ?? `addr-${Date.now()}`, defaultShipping: existing?.defaultShipping ?? first, defaultBilling: existing?.defaultBilling ?? first };
    write({ ...cur, addresses: existing ? cur.addresses.map((x) => (x.id === entry.id ? entry : x)) : [...cur.addresses, entry] });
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
    if (gone?.previewUrl) URL.revokeObjectURL(gone.previewUrl);
    logos = logos.filter((l) => l.id !== id);
    window.dispatchEvent(new Event(EVENT));
  }, []);

  return { ready, profile: state.profile, addresses: state.addresses, subscribed: state.subscribed, logos: logoList, saveProfile, setSubscribed, saveAddress, removeAddress, setDefault, addLogo, removeLogo };
}
