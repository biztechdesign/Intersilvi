"use client";

import { useEffect, useRef, useState } from "react";
import { Button, Checkbox, Dialog } from "@/design-system";

/** Kept in this browser tab only (prototype), so the guide does not open again once it has been confirmed. */
const KEY = "intersilvi:register-guide-understood";
const OPEN_DELAY_MS = 1500;

const STEPS = [
  "Register a main account for the association or company.",
  "Register yourself and the other members as individuals.",
  "When this is done, sign in to the main account (association or company).",
  "Under My account, open Find sub-accounts and search for yourself and the other members who should have access to the association's or company's information. They can then place orders.",
];

/**
 * "Register your account the right way": the client's existing guidance for associations and companies. It opens by
 * itself shortly after the customer lands on the registration page (as on the live store), until they tick "I have
 * understood how to register". The link on the page opens it again at any time.
 */
export function RegisterGuide() {
  const openRef = useRef<() => void>(() => {});
  const [understood, setUnderstood] = useState(false);

  useEffect(() => {
    if (window.sessionStorage.getItem(KEY) === "1") return;
    const t = window.setTimeout(() => openRef.current(), OPEN_DELAY_MS);
    return () => window.clearTimeout(t);
  }, []);

  return (
    <Dialog
      title="Register your account the right way"
      trigger={(open) => {
        openRef.current = open;
        return (
          <button type="button" onClick={open} className="-my-2.5 inline-flex min-h-11 items-center font-semibold text-fg-link underline underline-offset-2 hover:no-underline">
            How to register an association or company
          </button>
        );
      }}
      footer={(close) => (
        <Button
          variant="primary"
          disabled={!understood}
          onClick={() => {
            window.sessionStorage.setItem(KEY, "1");
            close();
          }}
        >
          Okay, continue
        </Button>
      )}
    >
      <div className="grid gap-5 text-body text-fg-secondary">
        <p>
          If you are an <span className="font-semibold text-fg">association or a company</span>, first register the main account, then register yourself and the other members as
          individuals who join it. That way everyone, now and later, can use the logos and see the order history that belong to the association or company.
        </p>
        <ol className="grid gap-3">
          {STEPS.map((s, i) => (
            <li key={s} className="flex gap-3">
              <span className="ds-numeric grid h-7 w-7 flex-none place-items-center rounded-full bg-selected-surface text-body-sm font-bold text-fg">{i + 1}</span>
              <span className="pt-0.5 text-body-sm text-fg">{s}</span>
            </li>
          ))}
        </ol>
        <Checkbox label="I have understood how to register" checked={understood} onChange={(e) => setUnderstood(e.target.checked)} className="border-t border-line pt-5" />
      </div>
    </Dialog>
  );
}
