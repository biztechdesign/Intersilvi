"use client";

import { useEffect, useState } from "react";
import { Alert, Button, FileUpload } from "@/design-system";
import { useAccountStore } from "@/lib/account/store";
import { authAdapter, type LinkedAccount } from "@/lib/auth/adapter";
import { printColours, uploadRules } from "@/lib/cart/motifs";
import { AccountEmpty, AccountHeading, AccountPanel, PrototypeNote } from "./parts";
import { LogoUploadFlow } from "./LogoUploadFlow";

/**
 * My logos: the library first, then the upload. Choosing a file opens the upload flow (LogoUploadFlow): description,
 * parent account and how the image is used, then optional clean-up and colour conversion, following the client's reference.
 * The library is the account's own: nothing is shared across accounts, and the prototype keeps logos for this page session
 * only. The cart's My logos tab reads a separate prototype list; one shared library needs the backend.
 */
export function LogosView() {
  const { logos, addLogo, removeLogo } = useAccountStore();
  const [accounts, setAccounts] = useState<LinkedAccount[]>([]);
  const [file, setFile] = useState<File | null>(null);
  const [saved, setSaved] = useState("");
  const [confirm, setConfirm] = useState<string | null>(null);
  const [resetKey, setResetKey] = useState(0);

  useEffect(() => {
    authAdapter.listAccounts().then(setAccounts);
  }, []);

  /* The flow closed (saved or cancelled): clear the picker so the same file can be chosen again. */
  function closeFlow() {
    setFile(null);
    setResetKey((k) => k + 1);
  }

  return (
    <>
      <AccountHeading title="My logo" />
      <div className="grid gap-6">
        <AccountPanel id="logo-library" title="Customer logo listing">
          <div aria-live="polite">{saved ? <Alert tone="success">{saved}</Alert> : null}</div>
          {logos.length === 0 ? (
            <AccountEmpty icon="image" title="No saved logos yet" body="Upload a logo below and it will appear here." />
          ) : (
            <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {logos.map((l) => (
                <li key={l.id} className="grid content-between gap-3 rounded-lg border border-line bg-surface p-3">
                  <div className="grid h-32 place-items-center overflow-hidden rounded-md bg-surface-sunken p-2">
                    {l.previewUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element -- local preview of an unsent file (object URL)
                      <img src={l.previewUrl} alt={l.description} className="max-h-full max-w-full object-contain" />
                    ) : (
                      <span className="text-body-sm text-fg-secondary">No preview</span>
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-body-sm font-semibold [overflow-wrap:anywhere]">{l.description}</p>
                    <p className="text-caption text-fg-secondary [overflow-wrap:anywhere]">{l.name}</p>
                    <p className="text-caption text-fg-secondary">
                      {l.parent} · {colourSummary(l)}
                    </p>
                    {l.colours?.length ? (
                      <ul aria-label="Colours" className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1">
                        {l.colours.map((hex, i) => (
                          <li key={i} className="ds-numeric flex items-center gap-1.5 text-caption text-fg-secondary">
                            <span aria-hidden="true" className="h-4 w-4 rounded-full shadow-[inset_0_0_0_1px_rgb(11_29_64/0.2)]" style={{ background: hex }} />
                            {hex.toUpperCase()}
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </div>
                  {confirm === l.id ? (
                    <div role="alert" className="flex flex-wrap items-center gap-2 text-body-sm">
                      <span className="font-semibold text-status-error">Delete this logo?</span>
                      <Button variant="destructive" size="sm" onClick={() => (removeLogo(l.id), setConfirm(null))}>
                        Delete
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => setConfirm(null)}>
                        Keep
                      </Button>
                    </div>
                  ) : (
                    <Button variant="text" size="sm" iconStart="trash" onClick={() => setConfirm(l.id)} className="justify-self-start">
                      Delete<span className="sr-only"> {l.description}</span>
                    </Button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </AccountPanel>

        <AccountPanel id="logo-upload" title="Upload logo" description={`${uploadRules.extensions.map((e) => e.toUpperCase()).join(", ")} files, up to ${uploadRules.maxSizeMb} MB. You can remove the background and change colours in the next step.`}>
          <div key={resetKey}>
            <FileUpload id="logo-file" label="Upload logo" accept={uploadRules.accept} maxSizeMb={uploadRules.maxSizeMb} onFile={(f) => (setSaved(""), setFile(f))} />
          </div>
        </AccountPanel>
      </div>
      <PrototypeNote />
      {file ? (
        <LogoUploadFlow
          file={file}
          accounts={accounts}
          onClose={closeFlow}
          onSave={(logo) => {
            addLogo(logo);
            setSaved("Logo added to your library.");
            closeFlow();
            document.getElementById("logo-library")?.scrollIntoView({ behavior: "smooth", block: "start" });
          }}
        />
      ) : null}
    </>
  );
}

function colourSummary(l: { colourMode: string; colour?: string; colours?: string[]; cleanup?: string[] }) {
  const parts: string[] = [];
  if (l.colours?.length) parts.push(`${l.colours.length} ${l.colours.length === 1 ? "colour" : "colours"}`);
  else if (l.colourMode === "convert" && l.colour) parts.push(`One colour: ${printColours.find((c) => c.id === l.colour)?.name ?? ""}`);
  else parts.push("Original colours");
  return [...parts, ...(l.cleanup ?? [])].join(" · ");
}
