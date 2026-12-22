"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Alert, Button, Dialog, Field, FileUpload, Icon, Select, StateMessage, Tabs, TextInput, cx } from "@/design-system";
import { FULL_COLOUR, metallicShades, motifCategories, motifs, uploadRules, type MotifCategory } from "@/lib/cart/motifs";
import { inkStencil, loadImageDataFromUrl, printStencil } from "@/lib/logo/imageOps";
import { useAccountStore, type SavedLogo } from "@/lib/account/store";
import type { AppliedLogo, LogoSource, PrintColourId } from "@/lib/cart/types";
import { LogoPrintColour } from "./LogoPrintColour";
import { MotifGlyph } from "./MotifGlyph";

/** What the dialog is previewing before the customer confirms. Nothing reaches the cart until "Use this …". */
interface Draft {
  source: LogoSource;
  assetId?: string;
  label: string;
  glyph?: string;
  previewUrl?: string;
  /** The original artwork is gone (page reloaded) and only the image in its print colour is left, so the colour can't change. */
  colourLocked?: boolean;
}

const PAGE = 12;
const FIRST_CUSTOM = "#0B1D40";
/** Size of the recoloured artwork: sharp on the preview disc, small enough to be kept with the cart. */
const STENCIL_SIDE = 360;

function toDraft(applied: AppliedLogo | undefined, logos: SavedLogo[]): Draft | null {
  if (!applied) return null;
  const glyph = applied.source === "motif" ? motifs.find((m) => m.id === applied.assetId)?.glyph : undefined;
  /* A saved logo is looked up in the library, so the preview is the exact saved artwork. */
  const saved = applied.source === "saved-logo" ? logos.find((l) => l.id === applied.assetId) : undefined;
  return { source: applied.source, assetId: applied.assetId, label: applied.label, glyph, previewUrl: saved?.previewUrl ?? applied.previewUrl, colourLocked: applied.source !== "motif" && !saved && !!applied.previewUrl && applied.colour !== FULL_COLOUR };
}

/** Square selectable tile used by the motif and saved-logo grids. */
function Tile({ selected, onClick, label, children, sub }: { selected: boolean; onClick: () => void; label: string; children: ReactNode; sub?: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={cx(
        "relative grid min-h-24 w-full content-center justify-items-center gap-1 rounded-md border bg-surface p-3 text-center transition-colors duration-fast hover:bg-surface-alt focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus",
        selected ? "border-selected bg-selected-surface shadow-[0_0_0_1px_rgb(var(--ds-color-selected))]" : "border-line",
      )}
    >
      {selected ? (
        <span aria-hidden="true" className="absolute right-1.5 top-1.5 grid h-5 w-5 place-items-center rounded-full bg-action-primary text-fg-inverse">
          <Icon name="check" size={14} />
        </span>
      ) : null}
      {children}
      <span className="text-body-sm font-medium text-fg">{label}</span>
      {sub}
    </button>
  );
}

function MotifsTab({ draft, onPick }: { draft: Draft | null; onPick: (d: Draft) => void }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<MotifCategory | "all">("all");
  const [shown, setShown] = useState(PAGE);
  const results = useMemo(() => motifs.filter((m) => (category === "all" || m.category === category) && m.name.toLowerCase().includes(query.trim().toLowerCase())), [query, category]);
  const chip = (id: MotifCategory | "all", label: string) => (
    <button
      key={id}
      type="button"
      aria-pressed={category === id}
      onClick={() => {
        setCategory(id);
        setShown(PAGE);
      }}
      className={cx(
        "min-h-9 rounded-full px-3.5 text-body-sm font-semibold transition-colors duration-fast focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus",
        category === id ? "bg-action-primary text-fg-inverse" : "bg-surface-soft text-fg hover:bg-action-secondary-hover",
      )}
    >
      {label}
    </button>
  );
  return (
    <div className="grid gap-4">
      <TextInput aria-label="Search motifs" type="search" placeholder="Search motifs (e.g. dog, horse, agility)" value={query} onChange={(e) => (setQuery(e.target.value), setShown(PAGE))} />
      <div className="flex flex-wrap gap-2" role="group" aria-label="Motif categories">
        {chip("all", "All")}
        {motifCategories.map((c) => chip(c.id, c.label))}
      </div>
      {results.length === 0 ? (
        <StateMessage
          icon="search"
          title="No motifs match your search"
          body="Try a different word or choose another category."
          action={
            <Button variant="outline" size="sm" onClick={() => (setQuery(""), setCategory("all"))}>
              Clear search
            </Button>
          }
        />
      ) : (
        <>
          <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-4">
            {results.slice(0, shown).map((m) => (
              <li key={m.id}>
                <Tile selected={draft?.source === "motif" && draft.assetId === m.id} label={m.name} onClick={() => onPick({ source: "motif", assetId: m.id, label: m.name, glyph: m.glyph })}>
                  <MotifGlyph glyph={m.glyph} size={40} />
                </Tile>
              </li>
            ))}
          </ul>
          {shown < results.length ? (
            <Button variant="text" size="sm" iconEnd="chevron-down" className="justify-self-center" onClick={() => setShown((n) => n + PAGE)}>
              Show more motifs
            </Button>
          ) : null}
        </>
      )}
    </div>
  );
}

/** My logos: the account's own library (the same list as My account, My logos). Nothing is listed unless the customer saved it. */
function LogosTab({ draft, onPick, logos }: { draft: Draft | null; onPick: (d: Draft) => void; logos: SavedLogo[] }) {
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<"recent" | "name">("recent");
  const results = useMemo(() => {
    const list = logos.filter((l) => l.description.toLowerCase().includes(query.trim().toLowerCase()));
    return [...list].sort((a, b) => (sort === "name" ? a.description.localeCompare(b.description) : b.addedAt.localeCompare(a.addedAt)));
  }, [query, sort, logos]);
  return (
    <div className="grid gap-4">
      {logos.length === 0 ? (
        <StateMessage icon="image" title="No saved logos yet" body="Upload a logo in the next tab and it is saved to My logos, so you can use it again." />
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_12rem]">
            <TextInput aria-label="Search my logos" type="search" placeholder="Search my logos" value={query} onChange={(e) => setQuery(e.target.value)} />
            <Select aria-label="Sort logos" value={sort} onChange={(e) => setSort(e.target.value as "recent" | "name")}>
              <option value="recent">Recently added</option>
              <option value="name">Name A–Z</option>
            </Select>
          </div>
          {results.length === 0 ? (
            <StateMessage icon="search" title="No logos match your search" action={<Button variant="outline" size="sm" onClick={() => setQuery("")}>Clear search</Button>} />
          ) : (
            <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {results.map((l) => (
                <li key={l.id}>
                  <Tile
                    selected={draft?.source === "saved-logo" && draft.assetId === l.id}
                    label={l.description}
                    onClick={() =>
                      onPick({
                        source: "saved-logo",
                        assetId: l.id,
                        label: l.description,
                        previewUrl: l.previewUrl,
                      })
                    }
                  >
                    {l.previewUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={l.previewUrl} alt="" className="h-14 w-full object-contain" />
                    ) : (
                      <MotifGlyph glyph="image" size={44} />
                    )}
                  </Tile>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}

/** Upload: the file is saved to the account's My logos, then selected. Uploads are never anonymous, one-off attachments. */
function UploadTab({ draft, onFile, onSave }: { draft: Draft | null; onFile: (file: File | null) => void; onSave: (description: string) => boolean }) {
  const [description, setDescription] = useState("");
  const [error, setError] = useState<string>();
  const pending = draft?.source === "upload";
  return (
    <div className="grid grid-cols-1 gap-4">
      <FileUpload
        label="Upload your logo"
        accept={uploadRules.accept}
        maxSizeMb={uploadRules.maxSizeMb}
        help={`${uploadRules.extensions.map((e) => e.toUpperCase()).join(", ")}, up to ${uploadRules.maxSizeMb} MB. Vector files (SVG, PDF) print sharpest.`}
        onFile={onFile}
      />
      {pending ? (
        <div className="grid gap-3">
          <Field id="cart-logo-description" label="Image description" error={error} help="Used to find the logo again in My logos.">
            <TextInput id="cart-logo-description" value={description} onChange={(e) => setDescription(e.target.value)} aria-invalid={error ? true : undefined} />
          </Field>
          <Button
            variant="primary"
            iconStart="upload"
            className="justify-self-start"
            onClick={() => {
              if (!description.trim()) return setError("Describe the logo, for example “Club crest, blue and white”.");
              setError(undefined);
              if (onSave(description.trim())) setDescription("");
            }}
          >
            Save to My logos
          </Button>
        </div>
      ) : (
        <p className="text-body-sm text-fg-muted">Choose a file to see it in the preview.</p>
      )}
      <Alert tone="info">Prototype: logos are kept in this browser tab only. Storage and artwork checks need the production backend.</Alert>
    </div>
  );
}

/**
 * Add / change logo or motif for ONE cart line. Three tabs (My logos, Predefined motifs, Upload logo) share one preview,
 * one confirmation. Motifs print in full colour (CMYK). Logos can also print in one chosen colour or a metallic, and the
 * preview follows at once. Nothing is applied until "Use this …"; Cancel, Escape and the close button leave the line as it was. Reopening starts from what is currently applied to that line.
 */
export function LogoMotifDialog({ productName, applied, onApply, trigger }: { productName: string; applied?: AppliedLogo; onApply: (logo: AppliedLogo | null) => void; trigger: (open: () => void) => ReactNode }) {
  const { logos, addLogo } = useAccountStore();
  const [draft, setDraft] = useState<Draft | null>(toDraft(applied, []));
  const [session, setSession] = useState(0);
  const url = useRef<string | null>(null);
  const [colour, setColour] = useState<PrintColourId>(applied?.colour ?? FULL_COLOUR);
  const [custom, setCustom] = useState(applied?.customColour ?? FIRST_CUSTOM);

  /* The stencil is made once per artwork, so changing the print colour only repaints it. `null` = the artwork can't be read. */
  const [stencil, setStencil] = useState<{ url: string; data: ImageData | null } | null>(null);
  const isLogo = !!draft && draft.source !== "motif";
  const artwork = isLogo && !draft.colourLocked ? draft.previewUrl : undefined;
  const recoloured = isLogo && colour !== FULL_COLOUR;
  useEffect(() => {
    if (!artwork || !recoloured) return;
    let live = true;
    loadImageDataFromUrl(artwork, STENCIL_SIDE).then(
      (d) => live && setStencil({ url: artwork, data: inkStencil(d) }),
      () => live && setStencil({ url: artwork, data: null }),
    );
    return () => {
      live = false;
    };
  }, [artwork, recoloured]);
  const current = artwork && stencil?.url === artwork ? stencil : null;
  const printed = useMemo(() => (recoloured && current?.data ? printStencil(current.data, metallicShades[colour] ?? [custom]) : undefined), [recoloured, current, colour, custom]);
  const preparing = recoloured && !!artwork && !current;
  const shownUrl = printed ?? draft?.previewUrl;

  useEffect(
    () => () => {
      if (url.current) URL.revokeObjectURL(url.current);
    },
    [],
  );

  const picked = useRef<File | null>(null);

  /* Saves the chosen file to My logos (the account library) and selects the saved logo. */
  function saveUpload(description: string): boolean {
    const file = picked.current;
    if (!file || !draft) return false;
    const saved = addLogo({ name: file.name, description, parent: "Personal account", colourMode: "keep", previewUrl: draft.previewUrl });
    url.current = null; /* the object URL now belongs to the library */
    picked.current = null;
    setDraft({ source: "saved-logo", assetId: saved.id, label: saved.description, previewUrl: saved.previewUrl });
    return true;
  }

  function onFile(file: File | null) {
    picked.current = file;
    if (url.current) URL.revokeObjectURL(url.current);
    url.current = null;
    if (!file) return setDraft((d) => (d?.source === "upload" ? null : d));
    const isImage = /\.(png|jpe?g|svg)$/i.test(file.name);
    if (isImage) url.current = URL.createObjectURL(file);
    setDraft({ source: "upload", label: file.name, glyph: isImage ? undefined : "picture_as_pdf", previewUrl: url.current ?? undefined });
  }

  /* My logos first when the customer has saved logos or uses one here; otherwise the motif catalogue is the useful start. */
  const startTab = applied?.source === "saved-logo" || logos.length > 0 ? "logos" : "motifs";
  const verb = draft?.source === "motif" ? "motif" : "logo";

  return (
    <Dialog
      size="xl"
      title={applied ? "Change logo/motif" : "Add logo/motif"}
      description={`For ${productName}. Your choice is applied only when you confirm.`}
      trigger={(open) =>
        trigger(() => {
          setDraft(toDraft(applied, logos));
          setColour(applied?.colour ?? FULL_COLOUR);
          setCustom(applied?.customColour ?? FIRST_CUSTOM);
          setSession((s) => s + 1);
          open();
        })
      }
      footer={(close) => (
        <>
          {applied ? (
            <Button
              variant="text"
              size="sm"
              iconStart="trash"
              className="mr-auto self-center text-status-error"
              onClick={() => {
                onApply(null);
                close();
              }}
            >
              Remove logo
            </Button>
          ) : null}
          <Button variant="outline" onClick={close}>
            Cancel
          </Button>
          {/* Phones: the main action comes first, full width; Remove and Cancel share the row under it. */}
          <Button
            variant="primary"
            className="max-sm:order-first max-sm:w-full"
            disabled={!draft || draft.source === "upload" || preparing}
            onClick={() => {
              if (!draft) return;
              onApply({ source: draft.source, assetId: draft.assetId, label: draft.label, previewUrl: shownUrl, colour: isLogo ? colour : FULL_COLOUR, customColour: isLogo && colour === "custom" ? custom : undefined });
              close();
            }}
          >
            Use this {verb}
          </Button>
        </>
      )}
    >
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_19rem]">
        <Tabs
          key={session}
          label="Logo and motif source"
          defaultId={startTab}
          items={[
            { id: "logos", label: "My logos", content: <LogosTab draft={draft} onPick={setDraft} logos={logos} /> },
            {
              id: "motifs",
              /* Shorter names on phones so all three tabs fit; screen readers always hear the full name. */
              label: (
                <>
                  <span className="sm:hidden" aria-hidden="true">Motifs</span>
                  <span className="max-sm:sr-only">Predefined motifs</span>
                </>
              ),
              content: <MotifsTab draft={draft} onPick={setDraft} />,
            },
            {
              id: "upload",
              label: (
                <>
                  <span className="sm:hidden" aria-hidden="true">Upload</span>
                  <span className="max-sm:sr-only">Upload logo</span>
                </>
              ),
              content: <UploadTab draft={draft} onFile={onFile} onSave={saveUpload} />,
            },
          ]}
        />
        {/*
         * Preview. From 1024px it is a side panel with a large disc. Below that it sits under the list as one compact row
         * (small disc left, details right), so it never becomes a large empty block on tablets and phones.
         */}
        <section aria-label="Preview" className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-4 gap-y-3 rounded-lg border border-line bg-surface-alt p-3 sm:p-4 lg:sticky lg:top-0 lg:grid-cols-1 lg:content-start lg:items-stretch lg:gap-4">
          <div className="hidden items-baseline justify-between gap-3 lg:flex">
            <h3 className="text-h5">Preview</h3>
            <span className="text-caption text-fg-muted">Centre disc</span>
          </div>
          {/* A round stand-in for the rosette's centre disc, so the artwork is judged at its real shape. */}
          <div className="grid place-items-center lg:rounded-md lg:border lg:border-line lg:bg-surface lg:py-4">
            <div
              className={cx(
                "grid aspect-square w-20 place-items-center overflow-hidden rounded-full bg-surface sm:w-24 lg:w-36",
                draft ? "shadow-[0_0_0_4px_rgb(var(--ds-color-surface)),0_0_0_5px_rgb(var(--ds-color-line-strong))] lg:shadow-[0_0_0_6px_rgb(var(--ds-color-surface-alt)),0_0_0_7px_rgb(var(--ds-color-line-strong))]" : "border-2 border-dashed border-line-strong",
              )}
            >
              {draft ? (
                shownUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={shownUrl} alt={`Preview of ${draft.label}`} className="h-[72%] w-[72%] object-contain" />
                ) : (
                  <>
                    <span className="lg:hidden">
                      <MotifGlyph glyph={draft.glyph ?? "image"} size={44} />
                    </span>
                    <span className="hidden lg:inline">
                      <MotifGlyph glyph={draft.glyph ?? "image"} size={80} />
                    </span>
                  </>
                )
              ) : (
                <Icon name="image" size={28} className="text-fg-muted lg:hidden" />
              )}
              {!draft ? <p className="hidden px-6 text-center text-body-sm text-fg-muted lg:block">Choose a motif or logo</p> : null}
            </div>
          </div>
          <div className="grid min-w-0 gap-2 lg:gap-4">
            {draft ? (
              <div className="grid gap-0.5">
                <h3 className="sr-only lg:hidden">Preview</h3>
                <p className="truncate text-body font-bold text-fg">{draft.label}</p>
                <p className="text-body-sm text-fg-muted">
                  {draft.source === "motif" ? "Predefined motif" : draft.source === "upload" ? "Uploaded, save it to My logos to use it" : "From My logos"}
                </p>
              </div>
            ) : (
              <p className="text-body-sm text-fg-muted lg:hidden">Choose a motif or logo to preview it on the centre disc.</p>
            )}
            {!isLogo ? (
              <div className="flex gap-2 text-body-sm text-fg-secondary lg:gap-2.5 lg:border-t lg:border-line lg:pt-4">
                <Icon name="palette" size={18} className="mt-0.5 flex-none text-fg-muted" />
                <p>
                  <span className="font-semibold text-fg">{draft ? "Printed in full colour (CMYK)" : "Choose the print colour"}</span>
                  <span className="hidden sm:inline">{draft ? ", exactly as shown." : " for your own logo: original colours, one colour or a metallic."}</span>
                </p>
              </div>
            ) : null}
          </div>
          {isLogo ? (
            <div className="col-span-full grid gap-3 border-t border-line pt-4">
              {draft.colourLocked ? (
                <p className="text-body-sm text-fg-secondary">To change the print colour, upload the logo again. The original is not kept after the page is reloaded.</p>
              ) : (
                <>
                  <LogoPrintColour key={session} colour={colour} custom={custom} onColour={setColour} onCustom={setCustom} />
                  {recoloured && (!artwork || current?.data === null) ? (
                    <p className="text-caption text-fg-muted">This file can&apos;t be previewed in the print colour. Your choice is still saved with the logo.</p>
                  ) : null}
                </>
              )}
            </div>
          ) : null}
        </section>
      </div>
    </Dialog>
  );
}
