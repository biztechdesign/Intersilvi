"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { Alert, Button, Field, FileUpload, Radio, Select, TextInput, describedBy } from "@/design-system";
import { useAccountStore, type LogoColourMode } from "@/lib/account/store";
import { authAdapter, type LinkedAccount } from "@/lib/auth/adapter";
import { printColours, uploadRules } from "@/lib/cart/motifs";
import { AccountEmpty, AccountHeading, AccountPanel, PrototypeNote } from "./parts";

const supported = printColours.filter((c) => c.supported);

/**
 * My logos: the library first, then the upload form. Parent account, colour handling, description and file follow the
 * client's reference. The library is the account's own: nothing is shared across accounts, and the prototype keeps logos for
 * this page session only. The cart's My logos tab reads a separate prototype list; one shared library needs the backend.
 */
export function LogosView() {
  const { logos, addLogo, removeLogo } = useAccountStore();
  const [accounts, setAccounts] = useState<LinkedAccount[]>([]);
  const [parent, setParent] = useState("");
  const [mode, setMode] = useState<LogoColourMode>("keep");
  const [colour, setColour] = useState("gold");
  const [description, setDescription] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [errors, setErrors] = useState<{ description?: string; file?: string }>({});
  const [saved, setSaved] = useState("");
  const [confirm, setConfirm] = useState<string | null>(null);
  const [resetKey, setResetKey] = useState(0);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    authAdapter.listAccounts().then((a) => {
      setAccounts(a);
      setParent(a[0]?.id ?? "");
    });
  }, []);

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const found = { description: description.trim() ? undefined : "Describe the logo, for example “Club crest, blue and white”.", file: file ? undefined : "Choose a logo file." };
    setErrors(found);
    setSaved("");
    if (found.description) return document.getElementById("logo-description")?.focus();
    if (found.file) return;
    addLogo({
      name: file!.name,
      description: description.trim(),
      parent: accounts.find((a) => a.id === parent)?.name ?? "Personal account",
      colourMode: mode,
      colour: mode === "convert" ? colour : undefined,
      previewUrl: file!.type.startsWith("image/") ? URL.createObjectURL(file!) : undefined,
    });
    setDescription("");
    setFile(null);
    setResetKey((k) => k + 1);
    setSaved("Logo added to your library.");
  }

  return (
    <>
      <AccountHeading title="My logos" description="Artwork you can use on your rosettes. Upload a logo once and use it again." />
      <div className="grid gap-6">
        <AccountPanel id="logo-library" title="Your logos">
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
                      {l.parent} · {l.colourMode === "keep" ? "Original colours" : `One colour: ${printColours.find((c) => c.id === l.colour)?.name ?? ""}`}
                    </p>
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

        <AccountPanel id="logo-upload" title="Upload a new logo" description={`${uploadRules.extensions.map((e) => e.toUpperCase()).join(", ")} files, up to ${uploadRules.maxSizeMb} MB.`}>
          <form ref={formRef} onSubmit={submit} noValidate className="grid gap-5">
            {accounts.length > 1 ? (
              <Field id="logo-parent" label="Parent account">
                <Select id="logo-parent" name="parent" value={parent} onChange={(e) => setParent(e.target.value)}>
                  {accounts.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                    </option>
                  ))}
                </Select>
              </Field>
            ) : null}
            <fieldset className="m-0 grid min-w-0 gap-3 border-0 p-0">
              <legend className="mb-1 p-0 text-label text-fg">Colours</legend>
              <Radio name="colour-mode" checked={mode === "keep"} onChange={() => setMode("keep")} label="Keep the original colours" />
              <Radio name="colour-mode" checked={mode === "convert"} onChange={() => setMode("convert")} label="Convert to one print colour" />
              {mode === "convert" ? (
                <Field id="logo-colour" label="Print colour">
                  <Select id="logo-colour" name="colour" value={colour} onChange={(e) => setColour(e.target.value)}>
                    {supported.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                        {c.finish ? ` (${c.finish})` : ""}
                      </option>
                    ))}
                  </Select>
                </Field>
              ) : null}
            </fieldset>
            <Field id="logo-description" label="Image description" error={errors.description} help="Used to find the logo again and as its text description.">
              <TextInput
                id="logo-description"
                name="description"
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                aria-invalid={errors.description ? true : undefined}
                aria-describedby={describedBy("logo-description", { error: errors.description, help: "Used to find the logo again and as its text description." })}
              />
            </Field>
            <div key={resetKey} className="grid gap-2">
              <FileUpload id="logo-file" label="Logo file" accept={uploadRules.accept} maxSizeMb={uploadRules.maxSizeMb} onFile={(f) => (setFile(f), setErrors((p) => ({ ...p, file: undefined })))} />
              {errors.file ? (
                <p role="alert" className="text-body-sm font-semibold text-status-error">
                  {errors.file}
                </p>
              ) : null}
            </div>
            <div>
              <Button type="submit" variant="primary" iconStart="upload">
                Upload logo
              </Button>
            </div>
          </form>
        </AccountPanel>
      </div>
      <PrototypeNote />
    </>
  );
}
