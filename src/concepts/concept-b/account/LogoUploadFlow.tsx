"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Alert, Button, Checkbox, Dialog, Field, Icon, QuantityStepper, Radio, Spinner, TextInput, Toggle, cx, describedBy, type IconName } from "@/design-system";
import type { LinkedAccount } from "@/lib/auth/adapter";
import { printColours } from "@/lib/cart/motifs";
import { colourName, detectPalette, fromHex, loadImageData, processable, recolour, removeBackground, removeWhite, suggestCount, toDataUrl, toHex, type RGB } from "@/lib/logo/imageOps";
import type { SavedLogo } from "@/lib/account/store";

/** Solid stand-ins for the print colours, used to recolour the preview. Metallics print as foil; this is an approximation. */
const PRINT_PRESETS: { id: string; name: string; rgb: RGB }[] = [
  { id: "gold", name: "Gold", rgb: [201, 161, 74] },
  { id: "silver", name: "Silver", rgb: [185, 188, 194] },
  { id: "black", name: "Black", rgb: [27, 27, 29] },
  { id: "bronze", name: "Bronze", rgb: [176, 107, 60] },
  { id: "white", name: "White", rgb: [255, 255, 255] },
];
const presetSwatch = (id: string) => printColours.find((c) => c.id === id)?.swatch;
const MAX_COLOURS = 15;
const DESCRIPTION_HELP = "Helps you find the logo again, and describes it to people who can't see it.";
const same = (a?: RGB | null, b?: RGB | null) => !!a && !!b && a[0] === b[0] && a[1] === b[1] && a[2] === b[2];

type Step = "details" | "convert" | "colour";
type Cleanup = { background: boolean; white: boolean };

export type NewLogo = Omit<SavedLogo, "id" | "addedAt">;

/**
 * Upload a logo, in steps, inside one dialog:
 *  1. Details: description, parent account, and how the image will be used (convert colours, or keep the original).
 *  2. Convert image colour: remove the background and/or white, then reduce to a number of colours.
 *  3. Change colour: map any detected colour to a print colour or a custom colour.
 * Processing runs on a canvas in the browser (lib/logo/imageOps.ts); nothing is sent until the storefront is connected.
 */
export function LogoUploadFlow({ file, accounts, onSave, onClose }: { file: File; accounts: LinkedAccount[]; onSave: (logo: NewLogo) => void; onClose: () => void }) {
  const [step, setStep] = useState<Step>("details");
  const [description, setDescription] = useState("");
  const [parent, setParent] = useState(accounts[0]?.id ?? "");
  const canProcess = processable(file);
  const [originalUrl, setOriginalUrl] = useState<string>();

  /* Pixels, loaded once the customer chooses to convert. */
  const [source, setSource] = useState<ImageData | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [pending, setPending] = useState<Cleanup>({ background: false, white: false });
  const [applied, setApplied] = useState<Cleanup>({ background: false, white: false });
  const [convert, setConvert] = useState(false);
  const [count, setCount] = useState(4);
  const [mapping, setMapping] = useState<(RGB | null)[]>([]);
  const [active, setActive] = useState(0);
  const [hexDraft, setHexDraft] = useState("");
  const [hexError, setHexError] = useState<string>();

  useEffect(() => {
    const url = URL.createObjectURL(file);
    setOriginalUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  useEffect(() => {
    if (step === "details" || source || loadError) return;
    loadImageData(file).then(
      (d) => {
        setSource(d);
        setCount(suggestCount(d, MAX_COLOURS));
      },
      () => setLoadError(true),
    );
  }, [step, source, loadError, file]);

  const cleaned = useMemo(() => {
    if (!source) return null;
    let d = source;
    if (applied.background) d = removeBackground(d);
    if (applied.white) d = removeWhite(d);
    return d;
  }, [source, applied]);

  const palette = useMemo(() => (cleaned && convert ? detectPalette(cleaned, count) : []), [cleaned, convert, count]);
  useEffect(() => setMapping(palette.map(() => null)), [palette]);

  const output = useMemo(() => {
    if (!cleaned) return null;
    return convert && palette.length ? recolour(cleaned, palette, palette.map((c, i) => mapping[i] ?? c)) : cleaned;
  }, [cleaned, convert, palette, mapping]);
  const previewUrl = useMemo(() => (output ? toDataUrl(output) : null), [output]);

  const accountName = accounts.find((a) => a.id === parent)?.name ?? "Personal account";
  const baseName = file.name.replace(/\.[^.]+$/, "");
  const finalColours = palette.map((c, i) => toHex(mapping[i] ?? c));

  function saveOriginal() {
    onSave({ name: file.name, description: description.trim() || baseName, parent: accountName, colourMode: "keep", previewUrl: canProcess ? URL.createObjectURL(file) : undefined });
  }
  function saveConverted() {
    onSave({
      name: file.name,
      description: description.trim() || baseName,
      parent: accountName,
      colourMode: convert ? "convert" : "keep",
      colours: convert ? finalColours : undefined,
      cleanup: [applied.background && "Background removed", applied.white && "White removed"].filter(Boolean) as string[],
      previewUrl: previewUrl ?? undefined,
    });
  }

  function setTarget(c: RGB) {
    setMapping((m) => m.map((x, i) => (i === active ? (same(c, palette[i]) ? null : c) : x)));
    setHexDraft(toHex(c));
    setHexError(undefined);
  }

  const title = step === "details" ? "Upload logo" : step === "convert" ? "Convert image colour" : "Change colour";
  const description_ = step === "details" ? "Step 1 of 2" : step === "convert" ? "Step 2 of 2" : `Colour ${active + 1} of ${palette.length}`;

  return (
    <Dialog
      openOnMount
      size={step === "details" ? "md" : "xl"}
      title={title}
      description={description_}
      trigger={() => null}
      onClose={onClose}
      footer={(close) =>
        step === "details" ? (
          <Button variant="outline" onClick={close}>
            Cancel
          </Button>
        ) : step === "convert" ? (
          <>
            <Button variant="outline" onClick={() => setStep("details")} iconStart="chevron-left">
              Back
            </Button>
            <Button variant="primary" onClick={saveConverted} disabled={!output} iconStart="check">
              Apply and save logo
            </Button>
          </>
        ) : (
          <Button variant="primary" onClick={() => setStep("convert")} iconStart="chevron-left">
            Back to options
          </Button>
        )
      }
    >
      {step === "details" ? (
        <div className="grid gap-6">
          <div className="flex items-center gap-3 rounded-md border border-line bg-surface-alt p-3">
            <span className="grid h-14 w-14 flex-none place-items-center overflow-hidden rounded-sm bg-surface">
              {canProcess && originalUrl ? (
                // eslint-disable-next-line @next/next/no-img-element -- local preview of an unsent file (object URL)
                <img src={originalUrl} alt="" className="max-h-full max-w-full object-contain" />
              ) : (
                <Icon name="document" size={24} />
              )}
            </span>
            <span className="min-w-0">
              <span className="block truncate text-body-sm font-semibold">{file.name}</span>
              <span className="ds-numeric block text-caption text-fg-muted">{(file.size / 1024).toFixed(0)} KB</span>
            </span>
          </div>

          <Field id="logo-description" label="Image description" optional help={DESCRIPTION_HELP}>
            <TextInput
              id="logo-description"
              name="description"
              placeholder={baseName}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              aria-describedby={describedBy("logo-description", { help: DESCRIPTION_HELP })}
            />
          </Field>

          {accounts.length > 1 ? (
            <fieldset className="m-0 grid min-w-0 gap-3 border-0 p-0">
              <legend className="mb-1 p-0 text-label text-fg">Parent account</legend>
              {accounts.map((a) => (
                <Radio key={a.id} id={`logo-parent-${a.id}`} name="logo-parent" checked={parent === a.id} onChange={() => setParent(a.id)} label={a.name} description={a.detail && a.detail !== a.name ? a.detail : undefined} />
              ))}
            </fieldset>
          ) : null}

          <div className="grid gap-3">
            <h3 className="text-label text-fg">How would you like to use this image?</h3>
            <ChoiceButton
              icon="pen"
              title="Convert image colours"
              body="Remove the background or white, reduce the logo to a set number of colours and change any of them."
              disabled={!canProcess}
              disabledNote="PDF files can only be used as they are. Upload a PNG, JPG or SVG to convert colours."
              onClick={() => setStep("convert")}
            />
            <ChoiceButton icon="image" title="Original image" body="Keep the image exactly as uploaded, with all its original colours." onClick={saveOriginal} />
          </div>
        </div>
      ) : loadError ? (
        <Alert tone="error" title="We couldn't read this image">
          Go back and keep the original image, or upload the logo as a PNG or JPG.
        </Alert>
      ) : !source ? (
        <div className="grid min-h-60 place-items-center">
          <Spinner label="Preparing your image" />
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-12">
          <figure className="m-0 grid content-start gap-2 md:col-span-7">
            <div className="grid h-56 w-full place-items-center sm:h-72 md:aspect-square md:h-auto overflow-hidden rounded-lg border border-line bg-[length:16px_16px] bg-[conic-gradient(rgb(var(--ds-color-surface-sunken))_25%,rgb(var(--ds-color-surface))_0_50%,rgb(var(--ds-color-surface-sunken))_0_75%,rgb(var(--ds-color-surface))_0)] p-4">
              {previewUrl ? (
                // eslint-disable-next-line @next/next/no-img-element -- generated preview (data URL)
                <img src={previewUrl} alt={`Preview of ${description.trim() || baseName}`} className="max-h-full max-w-full object-contain" />
              ) : null}
            </div>
            <figcaption className="text-caption text-fg-muted">The chequered pattern shows transparent areas.</figcaption>
          </figure>

          <div className="grid content-start gap-5 md:col-span-5">
            {step === "convert" ? (
              <>
                <fieldset className="m-0 grid min-w-0 gap-3 border-0 p-0">
                  <legend className="mb-1 p-0 text-h6">Clean up</legend>
                  <Checkbox
                    id="logo-remove-bg"
                    checked={pending.background}
                    disabled={convert}
                    onChange={(e) => setPending((p) => ({ ...p, background: e.target.checked }))}
                    label="Remove image background"
                    description="Give your image a transparent background."
                  />
                  <Checkbox
                    id="logo-remove-white"
                    checked={pending.white}
                    disabled={convert}
                    onChange={(e) => setPending((p) => ({ ...p, white: e.target.checked }))}
                    label="Remove all white"
                    description="For designs printed on a white product."
                  />
                  {convert ? (
                    <p className="text-caption text-fg-muted">Turn off colour conversion to change the clean-up.</p>
                  ) : (
                    <Button variant="outline" block onClick={() => setApplied(pending)} disabled={pending.background === applied.background && pending.white === applied.white}>
                      Remove and preview
                    </Button>
                  )}
                </fieldset>

                <div className="grid gap-4 rounded-lg bg-surface-alt p-card-sm">
                  <Toggle
                    id="logo-convert"
                    checked={convert}
                    onChange={(e) => setConvert(e.target.checked)}
                    label="Convert to a set number of colours"
                    description="Colours are detected from the image as it looks now."
                  />
                  {convert ? (
                    <>
                      <QuantityStepper id="logo-count" label="Number of colours" value={count} min={1} max={MAX_COLOURS} onChange={setCount} />
                      <div className="grid gap-2">
                        <h3 className="text-label text-fg">Detected colours</h3>
                        <p className="text-caption text-fg-muted">Select a colour to change it.</p>
                        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-2 lg:grid-cols-3">
                          {palette.map((c, i) => {
                            const to = mapping[i] ?? c;
                            return (
                              <li key={i}>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setActive(i);
                                    setHexDraft(toHex(to));
                                    setHexError(undefined);
                                    setStep("colour");
                                  }}
                                  className="flex min-h-11 w-full items-center justify-center gap-1.5 rounded-md border border-line bg-surface px-2 py-1.5 transition-colors duration-fast hover:border-fg-secondary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                                >
                                  <Swatch rgb={c} />
                                  <Icon name="arrow-right" size={16} className="text-fg-muted" />
                                  <Swatch rgb={to} />
                                  <span className="sr-only">
                                    Colour {i + 1}, {colourName(c)}
                                    {mapping[i] ? `, changed to ${colourName(to)}` : ""}. Change
                                  </span>
                                </button>
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    </>
                  ) : null}
                </div>
              </>
            ) : (
              <>
                <fieldset className="m-0 grid min-w-0 gap-3 border-0 p-0">
                  <legend className="mb-1 p-0 text-h6">Colour to change</legend>
                  <div className="flex flex-wrap gap-2">
                    {palette.map((c, i) => (
                      <SwatchChoice key={i} name="logo-active" rgb={mapping[i] ?? c} checked={active === i} label={`Colour ${i + 1}, ${colourName(mapping[i] ?? c)}`} onSelect={() => (setActive(i), setHexDraft(toHex(mapping[i] ?? c)), setHexError(undefined))} />
                    ))}
                  </div>
                </fieldset>

                <fieldset className="m-0 grid min-w-0 gap-3 border-0 p-0">
                  <legend className="mb-1 p-0 text-h6">Print colours</legend>
                  <div className="flex flex-wrap gap-3">
                    {PRINT_PRESETS.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setTarget(p.rgb)}
                        aria-pressed={same(mapping[active], p.rgb)}
                        className="grid justify-items-center gap-1 rounded-md p-1 text-caption text-fg-secondary focus-visible:outline focus-visible:outline-2 focus-visible:outline-focus"
                      >
                        <span
                          aria-hidden="true"
                          className={cx("block h-9 w-9 rounded-full shadow-[inset_0_0_0_1px_rgb(11_29_64/0.15)]", same(mapping[active], p.rgb) && "ring-2 ring-selected ring-offset-2")}
                          style={{ background: presetSwatch(p.id) }}
                        />
                        {p.name}
                      </button>
                    ))}
                  </div>
                </fieldset>

                <fieldset className="m-0 grid min-w-0 gap-3 border-0 p-0">
                  <legend className="mb-1 p-0 text-h6">Custom colour</legend>
                  <div className="flex items-end gap-3">
                    <label className="grid gap-1.5">
                      <span className="text-label text-fg">Picker</span>
                      <input
                        type="color"
                        value={(hexDraft.length === 7 && fromHex(hexDraft) ? hexDraft : toHex(mapping[active] ?? palette[active] ?? [0, 0, 0])).toLowerCase()}
                        onChange={(e) => setTarget(fromHex(e.target.value)!)}
                        className="h-11 w-14 cursor-pointer rounded-input border border-line-input bg-surface p-1"
                      />
                    </label>
                    <Field id="logo-hex" label="Hex code" error={hexError} className="min-w-0 flex-1">
                      <TextInput
                        id="logo-hex"
                        value={hexDraft}
                        spellCheck={false}
                        autoCapitalize="characters"
                        onChange={(e) => {
                          setHexDraft(e.target.value);
                          const c = fromHex(e.target.value);
                          if (c) setTarget(c);
                        }}
                        onBlur={() => setHexError(fromHex(hexDraft) ? undefined : "Enter a colour like #1B1B1D.")}
                        aria-invalid={hexError ? true : undefined}
                        aria-describedby={describedBy("logo-hex", { error: hexError })}
                      />
                    </Field>
                  </div>
                </fieldset>

                {mapping[active] ? (
                  <Button variant="text" className="justify-self-start" onClick={() => (setMapping((m) => m.map((x, i) => (i === active ? null : x))), setHexDraft(toHex(palette[active]!)))}>
                    Reset to the original colour
                  </Button>
                ) : null}
              </>
            )}
          </div>
        </div>
      )}
    </Dialog>
  );
}

function ChoiceButton({ icon, title, body, onClick, disabled, disabledNote }: { icon: IconName; title: string; body: string; onClick: () => void; disabled?: boolean; disabledNote?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="group grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-4 rounded-lg border border-line bg-surface p-4 text-left transition-colors duration-fast hover:border-fg-secondary hover:bg-surface-alt focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:cursor-not-allowed disabled:hover:border-line disabled:hover:bg-surface"
    >
      <span aria-hidden="true" className={cx("grid h-11 w-11 place-items-center rounded-full", disabled ? "bg-surface-alt text-fg-disabled" : "bg-surface-soft text-fg")}>
        <Icon name={icon} size={22} />
      </span>
      <span className="min-w-0">
        <span className={cx("block text-h6", disabled && "text-fg-disabled")}>{title}</span>
        <span className="mt-0.5 block text-body-sm text-fg-secondary">{disabled && disabledNote ? disabledNote : body}</span>
      </span>
      <Icon name="chevron-right" size={20} className={cx("text-fg-muted transition-transform duration-fast", !disabled && "group-hover:translate-x-0.5")} />
    </button>
  );
}

function Swatch({ rgb }: { rgb: RGB }) {
  return <span aria-hidden="true" className="block h-6 w-6 flex-none rounded-full shadow-[inset_0_0_0_1px_rgb(11_29_64/0.2)]" style={{ background: toHex(rgb) }} />;
}

function SwatchChoice({ name, rgb, checked, label, onSelect }: { name: string; rgb: RGB; checked: boolean; label: string; onSelect: () => void }): ReactNode {
  return (
    <label className="relative grid h-11 w-11 cursor-pointer place-items-center rounded-full has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-focus">
      <input type="radio" name={name} checked={checked} onChange={onSelect} className="peer sr-only" aria-label={label} />
      <span aria-hidden="true" className="block h-9 w-9 rounded-full shadow-[inset_0_0_0_1px_rgb(11_29_64/0.2)] peer-checked:ring-2 peer-checked:ring-selected peer-checked:ring-offset-2" style={{ background: toHex(rgb) }} />
      {checked ? <Icon name="check" size={16} className="absolute text-fg-inverse mix-blend-difference" /> : null}
    </label>
  );
}
