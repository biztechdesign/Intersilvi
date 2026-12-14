"use client";

import { useId, useState, type ReactNode } from "react";
import { Button, Dialog, Field, Icon, IconButton, Select, TextInput, cx, type IconName } from "@/design-system";
import { RosetteArt, PatternTile, type RosettePart } from "@/components/art/RosetteArt";
import { inkOn } from "@/components/art/color";
import { motifs, printColourName } from "@/lib/cart/motifs";
import type { AppliedLogo } from "@/lib/cart/types";
import { ribbonHex, ribbonName } from "@/lib/commerce/mock/ribbons";
import type { RibbonColourId, RibbonPatternId } from "@/lib/commerce/types";
import { LogoMotifDialog } from "../cart/LogoMotifDialog";
import { MotifGlyph } from "../cart/MotifGlyph";
import {
  CLASPS,
  COLOURS,
  CUTS,
  PARTS,
  PATTERNS,
  TASSELS,
  emptyParts,
  extrasOf,
  partLabel,
  partsArt,
  partsDone,
  partsStarted,
  patternName,
  patternSummary,
  plural,
  productOf,
  textsTotal,
  type PartId,
  type PartStyle,
  type Parts,
  type QuickLine,
  type TextVariant,
} from "./model";

type Update = (patch: Partial<QuickLine>) => void;

/**
 * One configuration control. Four looks, so required, optional and done read differently without relying on colour:
 *   required  "Choose colours": a neutral outlined button (warning only after a failed add-to-cart, see `invalid`).
 *   optional  "Add logo": a low-emphasis text action with a plus.
 *   set       the chosen value with an edit mark.
 *   invalid   red outline plus a message under the control (rendered by the cell).
 */
function CellButton({
  id,
  state,
  invalid,
  icon,
  onClick,
  label,
  describedBy,
  children,
}: {
  id?: string;
  state: "required" | "optional" | "set";
  invalid?: boolean;
  icon?: IconName;
  onClick: () => void;
  label: string;
  describedBy?: string;
  children: ReactNode;
}) {
  return (
    <button
      id={id}
      type="button"
      onClick={onClick}
      aria-label={label}
      aria-describedby={describedBy}
      className={cx(
        "group/cell flex min-h-11 w-full min-w-0 items-center gap-2 rounded-md border px-3 py-0.5 text-left text-body-sm transition-[border-color,background-color,box-shadow] duration-fast ease-standard focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus",
        state === "optional"
          ? "!gap-1.5 whitespace-nowrap border-transparent !px-2 font-semibold text-fg-link hover:bg-surface-soft active:bg-surface-alt"
          : "border-line-input bg-surface text-fg hover:border-fg-secondary active:bg-surface-alt",
        invalid && "!border-status-error shadow-[0_0_0_1px_rgb(var(--ds-color-status-error))]",
      )}
    >
      {state !== "set" && icon ? <Icon name={icon} size={20} className="flex-none" /> : null}
      <span className="flex min-w-0 flex-1 items-center gap-2">{children}</span>
      {state === "set" ? <Icon name="pen" size={16} className="flex-none text-fg-secondary transition-colors duration-fast group-hover/cell:text-fg" /> : null}
    </button>
  );
}

/** The chosen value inside a control. Wraps to a second line only when the column is too narrow; the full text is in the title. */
const Value = ({ primary }: { primary: string }) => (
  <span className="line-clamp-2 min-w-0 font-semibold leading-tight" title={primary}>
    {primary}
  </span>
);

/**
 * Secondary detail under a control (centre colour, print colour, first text). It sits below the control, so every
 * control in a row keeps the same height and the controls line up across columns.
 */
const Note = ({ children, className }: { children: ReactNode; className?: string }) => (
  <p className={cx("mt-1 line-clamp-2 text-caption leading-snug text-fg-secondary", className)} title={typeof children === "string" ? children : undefined}>
    {children}
  </p>
);

export function CellError({ id, children }: { id: string; children: ReactNode }) {
  return (
    <p id={id} className="mt-1.5 flex items-start gap-1 text-caption font-semibold text-status-error">
      <Icon name="x-circle" size={16} className="flex-none" />
      {children}
    </p>
  );
}

const CancelSave = (onSave: () => void, saveLabel: string) =>
  function Footer(close: () => void) {
    return (
      <>
        <Button variant="outline" onClick={close}>
          Cancel
        </Button>
        <Button
          variant="primary"
          onClick={() => {
            onSave();
            close();
          }}
        >
          {saveLabel}
        </Button>
      </>
    );
  };

/* ---------- Colour & pattern per part ---------- */

const PART_OF_ART: Record<RosettePart, PartId> = {
  "ring-0": "rosette",
  "ring-1": "middle",
  centre: "centre",
  tails: "ribbon",
};
const ART_OF_PART: Record<PartId, RosettePart> = {
  rosette: "ring-0",
  middle: "ring-1",
  centre: "centre",
  ribbon: "tails",
};
const SHORT: Record<PartId, string> = {
  rosette: "Rosette",
  middle: "Middle",
  centre: "Centre",
  ribbon: "Ribbon",
};

/** A round chip showing a part's colour and pattern; dashed and empty while the part has no colour. */
function PartDot({ style, size = 16 }: { style: PartStyle; size?: number }) {
  const uid = useId().replace(/:/g, "");
  if (!style.colour) return <span aria-hidden="true" className="block flex-none rounded-full border border-dashed border-fg-muted" style={{ width: size, height: size }} />;
  const hex = ribbonHex(style.colour);
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 16 16" className="flex-none rounded-full shadow-[inset_0_0_0_1px_rgb(var(--ds-color-line))]">
      {style.pattern ? (
        <defs>
          <PatternTile id={`d-${uid}`} kind={style.pattern} ink={style.patternInk ? ribbonHex(style.patternInk) : inkOn(hex)} />
        </defs>
      ) : null}
      <circle cx="8" cy="8" r="7.5" fill={hex} stroke="rgb(0 0 0 / 0.15)" strokeWidth="1" />
      {style.pattern ? <circle cx="8" cy="8" r="7.5" fill={`url(#d-${uid})`} /> : null}
    </svg>
  );
}

/** Pattern preview tile for the pattern picker, drawn on the selected part's colour when it has one. */
function PatternPreview({ kind, bg = "#eef1f6", ink = "#16244f" }: { kind?: RibbonPatternId; bg?: string; ink?: string }) {
  const uid = useId().replace(/:/g, "");
  return (
    <svg aria-hidden="true" viewBox="0 0 48 32" className="h-8 w-12 rounded-sm shadow-[inset_0_0_0_1px_rgb(0_0_0/0.08)]">
      {kind ? (
        <defs>
          <PatternTile id={`pp-${uid}`} kind={kind} ink={ink} />
        </defs>
      ) : null}
      <rect width="48" height="32" fill={bg} />
      {kind ? <rect width="48" height="32" fill={`url(#pp-${uid})`} /> : <path d="M17 9l14 14M31 9L17 23" stroke="#8d9097" strokeWidth="1.6" strokeLinecap="round" />}
    </svg>
  );
}

const Step = ({ n, title, aside, children }: { n: number; title: string; aside?: ReactNode; children: ReactNode }) => (
  <section className="grid gap-3">
    <header className="flex flex-wrap items-center justify-between gap-2">
      <h3 className="flex items-center gap-2 text-label text-fg">
        <span className="ds-numeric grid h-6 w-6 place-items-center rounded-full bg-action-primary text-caption font-bold text-fg-inverse">{n}</span>
        {title}
      </h3>
      {aside}
    </header>
    {children}
  </section>
);

/**
 * A row of ribbon colour circles. `auto` adds a first "Automatic" choice (no value), used for print colours where the
 * default is a legible ink picked from the part colour.
 */
function ColourChoices({
  label,
  value,
  onChange,
  size = "md",
  auto,
}: {
  label: string;
  value?: RibbonColourId;
  onChange: (id: RibbonColourId | undefined) => void;
  size?: "md" | "sm";
  auto?: boolean;
}) {
  const outer = size === "md" ? "h-9 w-9" : "h-8 w-8";
  const inner = size === "md" ? "h-8 w-8" : "h-7 w-7";
  const ring = (on: boolean) =>
    on
      ? "shadow-[0_0_0_2px_rgb(var(--ds-color-surface)),0_0_0_4px_rgb(var(--ds-color-action-primary))]"
      : "hover:shadow-[0_0_0_2px_rgb(var(--ds-color-surface)),0_0_0_4px_rgb(var(--ds-color-line-input))]";
  const base = cx("grid place-items-center rounded-full transition-shadow duration-fast focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus", outer);
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-2">
      {auto ? (
        <button type="button" role="radio" aria-checked={!value} aria-label="Automatic" title="Automatic" onClick={() => onChange(undefined)} className={cx(base, ring(!value))}>
          <span className={cx("grid place-items-center rounded-full border border-dashed border-fg-muted text-caption font-bold text-fg-secondary", inner)}>A</span>
        </button>
      ) : null}
      {COLOURS.map((c) => {
        const on = value === c.id;
        return (
          <button key={c.id} type="button" role="radio" aria-checked={on} aria-label={c.name} title={c.name} onClick={() => onChange(c.id)} className={cx(base, ring(on))}>
            <span className={cx("grid place-items-center rounded-full border border-black/15", inner)} style={{ background: c.hex }}>
              {on ? (
                <span style={{ color: inkOn(c.hex) }} className="grid place-items-center">
                  <Icon name="check" size={size === "md" ? 18 : 16} />
                </span>
              ) : null}
            </span>
          </button>
        );
      })}
    </div>
  );
}

/** A small sub-heading inside a step, e.g. "Pattern colour". */
const SubLabel = ({ children, aside }: { children: ReactNode; aside?: ReactNode }) => (
  <p className="flex flex-wrap items-center justify-between gap-2 text-body-sm font-semibold text-fg">
    {children}
    {aside ? <span className="text-body-sm font-normal text-fg-secondary">{aside}</span> : null}
  </p>
);

/**
 * Colour and pattern per part. The customer selects a part (in the picture or the list), then sets its colour (1), its
 * printed text when the part takes text (2), and an optional pattern with its print colour (next step). Choices apply to
 * the selected part straight away. Changes are a draft until "Save choices". Required: every part needs a colour.
 */
export function ColoursCell({ line, update, showErrors }: { line: QuickLine; update: Update; showErrors: boolean }) {
  const uid = useId().replace(/:/g, "");
  const p = productOf(line);
  const [draft, setDraft] = useState<Parts>(line.parts);
  const [active, setActive] = useState<PartId>("rosette");
  const started = partsStarted(line.parts);
  const done = partsDone(line.parts);
  const invalid = showErrors && !done;
  const errId = `${uid}-err`;
  const part = PARTS.find((x) => x.id === active)!;
  const cur = draft[active];
  const curHex = cur.colour ? ribbonHex(cur.colour) : undefined;
  const set = (patch: Partial<PartStyle>) => setDraft((d) => ({ ...d, [active]: { ...d[active], ...patch } }));
  const patternStep = part.text ? 3 : 2;

  return (
    <div className="min-w-0">
      <Dialog
        size="xl"
        title={`Colour & pattern per part`}
        description={`${p.name} · Art. no. ${p.articleNumber} · ${PARTS.length} parts`}
        trigger={(open) => (
          <button
            id={`colours-${line.key}`}
            type="button"
            aria-describedby={invalid ? errId : undefined}
            aria-label={started ? `Colours for ${p.name}: ${PARTS.map((x) => `${x.name} ${partLabel(line.parts[x.id])}`).join(", ")}. Change` : `Choose colours for ${p.name}`}
            onClick={() => {
              setDraft(structuredClone(line.parts));
              setActive("rosette");
              open();
            }}
            className={cx(
              "group/cell flex min-h-11 w-full min-w-0 items-center gap-2 rounded-md border bg-surface px-3 text-left text-body-sm text-fg transition-[border-color,background-color,box-shadow] duration-fast ease-standard hover:border-fg-secondary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus active:bg-surface-alt",
              started ? "border-line-input px-2 py-1.5" : "border-line-input py-0.5",
              invalid && "!border-status-error shadow-[0_0_0_1px_rgb(var(--ds-color-status-error))]",
            )}
          >
            {started ? (
              <>
                <span className="grid min-w-0 flex-1 grid-cols-2 gap-x-2 gap-y-1">
                  {PARTS.map((x) => (
                    <span key={x.id} className="flex min-w-0 items-center gap-1.5 text-caption text-fg">
                      <PartDot style={line.parts[x.id]} size={14} />
                      <span className="truncate">{SHORT[x.id]}</span>
                    </span>
                  ))}
                </span>
                <Icon name="pen" size={16} className="flex-none text-fg-secondary transition-colors duration-fast group-hover/cell:text-fg" />
              </>
            ) : (
              <>
                <Icon name="palette" size={20} className="flex-none" />
                <span className="min-w-0 flex-1">Choose colours</span>
              </>
            )}
          </button>
        )}
        footer={CancelSave(() => update({ parts: draft }), "Save choices")}
      >
        <div className="grid gap-6 md:grid-cols-[15rem_minmax(0,1fr)]">
          {/* Parts: select the part to edit */}
          <section aria-label="Parts" className="grid min-w-0 grid-cols-[minmax(0,1fr)] content-start gap-3">
            <header className="flex items-center justify-between gap-2">
              <h3 className="text-label text-fg">Select a part</h3>
              <Button size="sm" variant="outline" onClick={() => setDraft(emptyParts())} disabled={!partsStarted(draft)}>
                Clear all
              </Button>
            </header>
            <figure className="grid justify-items-center rounded-md bg-surface-sunken p-3">
              <RosetteArt spec={partsArt(p, draft)} onPart={(a) => setActive(PART_OF_ART[a])} activePart={ART_OF_PART[active]} className="h-48 w-auto" />
              <figcaption className="sr-only">Click a part in the picture or in the list to select it.</figcaption>
            </figure>
            <ul className="grid grid-cols-[minmax(0,1fr)] gap-2">
              {PARTS.map((x) => {
                const s = draft[x.id];
                const on = active === x.id;
                return (
                  <li
                    key={x.id}
                    className={cx(
                      "flex items-center gap-1 rounded-md border pr-1 transition-colors duration-fast",
                      on ? "border-action-primary bg-surface-soft shadow-[inset_0_0_0_1px_rgb(var(--ds-color-action-primary))]" : "border-line bg-surface",
                    )}
                  >
                    <button
                      type="button"
                      aria-pressed={on}
                      onClick={() => setActive(x.id)}
                      aria-label={`${x.name}: ${partLabel(s)}`}
                      className="flex min-h-14 min-w-0 flex-1 items-center gap-2.5 rounded-md py-1.5 pl-1.5 pr-1 text-left hover:bg-surface-alt focus-visible:outline focus-visible:outline-2 focus-visible:outline-focus"
                    >
                      <span className="grid h-11 w-11 flex-none place-items-center rounded-sm bg-surface-sunken p-1">
                        <RosetteArt spec={partsArt(p, draft)} only={ART_OF_PART[x.id]} className="h-full w-full" />
                      </span>
                      <PartDot style={s} size={18} />
                      <span className="min-w-0 flex-1">
                        <span className="block text-body-sm font-semibold text-fg">{x.name}</span>
                        <span className={cx("block truncate text-caption", s.colour ? "text-fg-secondary" : "text-fg-muted")} title={partLabel(s)}>
                          {partLabel(s)}
                        </span>
                      </span>
                    </button>
                    {s.colour ? <IconButton icon="close" size="sm" label={`Clear ${x.name}`} onClick={() => setDraft((d) => ({ ...d, [x.id]: {} }))} /> : null}
                  </li>
                );
              })}
            </ul>
          </section>

          {/* Steps for the selected part */}
          <div className="grid content-start gap-6">
            <Step n={1} title={`Colour: ${part.name}`} aside={<span className="text-body-sm text-fg-secondary">{cur.colour ? <strong className="text-fg">{ribbonName(cur.colour)}</strong> : "No colour selected"}</span>}>
              <ColourChoices label={`${part.name} colour`} value={cur.colour} onChange={(id) => set({ colour: id })} />
            </Step>

            {part.text ? (
              <Step n={2} title={`Text on the ${part.name.toLowerCase()}`}>
                <div className="grid gap-4">
                  <Field id={`${uid}-text`} label="Text (optional)">
                    <TextInput id={`${uid}-text`} value={cur.text ?? ""} maxLength={30} placeholder="e.g. Champion 2026" onChange={(e) => set({ text: e.target.value })} />
                  </Field>
                  <div className="grid gap-2">
                    <SubLabel aside={cur.textInk ? ribbonName(cur.textInk) : "Automatic"}>Text colour</SubLabel>
                    <ColourChoices label="Text colour" size="sm" auto value={cur.textInk} onChange={(id) => set({ textInk: id })} />
                  </div>
                </div>
              </Step>
            ) : null}

            <Step n={patternStep} title="Pattern (optional)">
              <div className="grid gap-4">
                <div role="radiogroup" aria-label="Pattern" className="grid grid-cols-4 gap-2">
                  {[undefined, ...PATTERNS.map((x) => x.id)].map((id) => {
                    const on = cur.pattern === id;
                    return (
                      <button
                        key={id ?? "none"}
                        type="button"
                        role="radio"
                        aria-checked={on}
                        onClick={() => set({ pattern: id, patternInk: id ? cur.patternInk : undefined })}
                        className={cx(
                          "grid justify-items-center gap-1 rounded-md border p-2 text-caption transition-colors duration-fast focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus",
                          on
                            ? "border-action-primary bg-surface-soft font-semibold text-fg shadow-[inset_0_0_0_1px_rgb(var(--ds-color-action-primary))]"
                            : "border-line text-fg-secondary hover:border-fg-secondary hover:text-fg",
                        )}
                      >
                        <PatternPreview kind={id} bg={curHex} ink={cur.patternInk ? ribbonHex(cur.patternInk) : curHex ? inkOn(curHex) : undefined} />
                        {id ? patternName(id) : "No pattern"}
                      </button>
                    );
                  })}
                </div>
                {cur.pattern ? (
                  <div className="grid gap-2">
                    <SubLabel aside={cur.patternInk ? ribbonName(cur.patternInk) : "Automatic"}>Pattern colour</SubLabel>
                    <ColourChoices label="Pattern colour" size="sm" auto value={cur.patternInk} onChange={(id) => set({ patternInk: id })} />
                  </div>
                ) : null}
              </div>
            </Step>
          </div>
        </div>
      </Dialog>
      {started && !invalid && patternSummary(line.parts) ? <Note>{patternSummary(line.parts)}</Note> : null}
      {invalid ? <CellError id={errId}>{started ? "Choose a colour for every part" : "Choose colours"}</CellError> : null}
    </div>
  );
}

function LogoThumb({ logo }: { logo: AppliedLogo }) {
  /* An uploaded logo's preview does not survive a reload: fall back to a neutral mark. */
  const [broken, setBroken] = useState(false);
  const glyph = logo.source === "motif" ? motifs.find((m) => m.id === logo.assetId)?.glyph : undefined;
  return (
    <span className="grid h-8 w-8 flex-none place-items-center overflow-hidden rounded-sm border border-line bg-surface">
      {logo.previewUrl && !broken ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={logo.previewUrl} alt="" onError={() => setBroken(true)} className="max-h-full max-w-full object-contain" />
      ) : (
        <MotifGlyph glyph={glyph ?? "image"} size={24} />
      )}
    </span>
  );
}

/** Logo or motif: the cart's own dialog (My logos, motifs, upload), so the choice carries over unchanged. Optional. */
export function LogoCell({ line, update }: { line: QuickLine; update: Update }) {
  const p = productOf(line);
  const logo = line.logo;
  if (!p.rules.logo.accepted)
    return (
      <p className="flex min-h-11 items-center gap-2 px-3 text-body-sm text-fg-muted">
        <Icon name="info" size={18} className="flex-none" />
        Not available for this product
      </p>
    );
  return (
    <div className="min-w-0">
      <LogoMotifDialog
        productName={p.name}
        applied={logo}
        onApply={(l) => update({ logo: l ?? undefined })}
        trigger={(open) => (
          <CellButton
            state={logo ? "set" : "optional"}
            icon="plus"
            onClick={open}
            label={logo ? `Logo for ${p.name}: ${logo.label}, printed in ${printColourName(logo.colour)}. Change` : `Add logo or motif to ${p.name}`}
          >
            {logo ? (
              <>
                <LogoThumb logo={logo} />
                <Value primary={logo.label} />
              </>
            ) : (
              "Add logo"
            )}
          </CellButton>
        )}
      />
      {logo ? <Note>{`Print: ${printColourName(logo.colour)}`}</Note> : null}
    </div>
  );
}

/**
 * Printed texts, each with its own quantity ("Class 1" × 25). The total of the text quantities becomes the item's
 * quantity, so a club can order every class on one row. Optional.
 */
export function TextsCell({ line, update }: { line: QuickLine; update: Update }) {
  const uid = useId().replace(/:/g, "");
  const p = productOf(line);
  const blank = (): TextVariant => ({ text: "", quantity: 1 });
  const [draft, setDraft] = useState<TextVariant[]>([blank()]);
  const count = line.texts.length;
  const total = textsTotal(draft.filter((t) => t.text.trim()));
  const edit = (i: number, patch: Partial<TextVariant>) => setDraft((d) => d.map((t, j) => (j === i ? { ...t, ...patch } : t)));
  return (
    <div className="min-w-0">
      <Dialog
        title="Texts by quantity"
        description="Enter the text to print on the product and how many rosettes get each text. The total becomes the item's quantity."
        trigger={(open) => (
          <CellButton
            state={count ? "set" : "optional"}
            icon="plus"
            label={count ? `Texts for ${p.name}: ${plural(count, "text")}, ${textsTotal(line.texts)} pieces. Change` : `Add texts to ${p.name}`}
            onClick={() => {
              setDraft(line.texts.length ? structuredClone(line.texts) : [blank()]);
              open();
            }}
          >
            {count ? (
              <span className="flex min-w-0 items-center gap-2 font-semibold">
                Texts
                <span className="ds-numeric grid h-5 min-w-5 place-items-center rounded-full bg-action-primary px-1.5 text-caption font-bold text-fg-inverse">{count}</span>
              </span>
            ) : (
              "Add texts"
            )}
          </CellButton>
        )}
        footer={CancelSave(() => {
          const texts = draft
            .map((t) => ({
              text: t.text.trim(),
              quantity: Math.max(1, Math.floor(t.quantity) || 1),
            }))
            .filter((t) => t.text);
          update(texts.length ? { texts, quantityFromTexts: true, quantity: textsTotal(texts) } : { texts, quantityFromTexts: false });
        }, "Save texts")}
      >
        <div className="grid gap-3">
          <div className="hidden grid-cols-[1.75rem_minmax(0,1fr)_6rem_2.25rem] gap-2 text-label text-fg-secondary sm:grid">
            <span aria-hidden="true" />
            <span>Text</span>
            <span>Quantity</span>
            <span className="sr-only">Remove</span>
          </div>
          <ol className="grid gap-2">
            {draft.map((t, i) => (
              <li key={i} className="grid grid-cols-[1.75rem_minmax(0,1fr)_6rem_2.25rem] items-center gap-2">
                <span aria-hidden="true" className="ds-numeric grid h-7 w-7 place-items-center rounded-sm bg-surface-alt text-caption font-bold text-fg">
                  {i + 1}
                </span>
                <label htmlFor={`${uid}-t${i}`} className="sr-only">{`Text ${i + 1}`}</label>
                <TextInput id={`${uid}-t${i}`} value={t.text} placeholder="e.g. Class 1 – Novice" onChange={(e) => edit(i, { text: e.target.value })} />
                <label htmlFor={`${uid}-q${i}`} className="sr-only">{`Quantity for text ${i + 1}`}</label>
                <TextInput
                  id={`${uid}-q${i}`}
                  type="number"
                  inputMode="numeric"
                  min={1}
                  value={t.quantity}
                  onChange={(e) => edit(i, { quantity: Number(e.target.value) })}
                  className="ds-numeric text-center"
                />
                <IconButton
                  icon="close"
                  size="sm"
                  label={`Remove text ${i + 1}`}
                  disabled={draft.length === 1 && !t.text}
                  onClick={() => setDraft((d) => (d.length === 1 ? [blank()] : d.filter((_, j) => j !== i)))}
                />
              </li>
            ))}
          </ol>
          <button
            type="button"
            onClick={() => {
              setDraft((d) => [...d, blank()]);
              setTimeout(() => document.getElementById(`${uid}-t${draft.length}`)?.focus(), 0);
            }}
            className="flex min-h-11 items-center justify-center gap-2 rounded-md border border-dashed border-line-input text-body-sm font-semibold text-fg-link hover:border-fg-secondary hover:bg-surface-soft focus-visible:outline focus-visible:outline-2 focus-visible:outline-focus"
          >
            <Icon name="plus" size={18} />
            Add text
          </button>
          <p className="flex items-baseline justify-end gap-2 rounded-md bg-surface-alt px-4 py-3 text-body-sm text-fg-secondary">
            Total quantity:
            <strong className="ds-numeric text-h5 text-fg">{total}</strong>
          </p>
        </div>
      </Dialog>
      {count ? <Note>{line.texts.map((t) => `${t.text} ×${t.quantity}`).join(", ")}</Note> : null}
    </div>
  );
}

/** Extras: tassel, clasp / attachment and ribbon cut. Optional; no extra price in the prototype catalogue. */
export function ExtrasCell({ line, update }: { line: QuickLine; update: Update }) {
  const id = useId();
  const p = productOf(line);
  const extras = extrasOf(line);
  const [draft, setDraft] = useState({
    tassel: line.tassel,
    clasp: line.clasp,
    cut: line.cut,
  });
  return (
    <div className="min-w-0">
      <Dialog
        title="Extras"
        description={p.name}
        trigger={(open) => (
          <CellButton
            state={extras.length ? "set" : "optional"}
            icon="plus"
            onClick={() => {
              setDraft({
                tassel: line.tassel,
                clasp: line.clasp,
                cut: line.cut,
              });
              open();
            }}
            label={extras.length ? `Extras for ${p.name}: ${extras.join(", ")}. Change` : `Add extras to ${p.name}`}
          >
            {extras.length ? <Value primary={plural(extras.length, "extra")} /> : "Add extras"}
          </CellButton>
        )}
        footer={CancelSave(() => update(draft), "Save extras")}
      >
        <div className="grid gap-5">
          <Field id={`${id}-tassel`} label="Tassel">
            <Select
              id={`${id}-tassel`}
              value={draft.tassel}
              onChange={(e) =>
                setDraft((d) => ({
                  ...d,
                  tassel: e.target.value as QuickLine["tassel"],
                }))
              }
            >
              {TASSELS.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field id={`${id}-clasp`} label="Clasp / attachment">
            <Select
              id={`${id}-clasp`}
              value={draft.clasp}
              onChange={(e) =>
                setDraft((d) => ({
                  ...d,
                  clasp: e.target.value as QuickLine["clasp"],
                }))
              }
            >
              {CLASPS.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field id={`${id}-cut`} label="Ribbon cut">
            <Select
              id={`${id}-cut`}
              value={draft.cut}
              onChange={(e) =>
                setDraft((d) => ({
                  ...d,
                  cut: e.target.value as QuickLine["cut"],
                }))
              }
            >
              {CUTS.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </Field>
        </div>
      </Dialog>
      {extras.length ? <Note>{extras.join(" · ")}</Note> : null}
    </div>
  );
}
