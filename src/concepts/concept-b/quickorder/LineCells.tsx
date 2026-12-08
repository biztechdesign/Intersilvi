"use client";

import { useId, useState, type ReactNode } from "react";
import { Button, Dialog, Field, Icon, Select, Textarea, cx, type IconName } from "@/design-system";
import { RosetteSwatch } from "@/components/art/RosetteSwatch";
import { motifs, printColourName } from "@/lib/cart/motifs";
import type { AppliedLogo } from "@/lib/cart/types";
import { LogoMotifDialog } from "../cart/LogoMotifDialog";
import { MotifGlyph } from "../cart/MotifGlyph";
import { CentrePicker, VariantPicker } from "../product/OptionPickers";
import { CUTS, TASSELS, extrasOf, plural, productOf, type QuickLine } from "./model";

type Update = (patch: Partial<QuickLine>) => void;

/**
 * One configuration control. Four looks, so required, optional and done read differently without relying on colour:
 *   required  "Choose colours": a neutral outlined button (warning only after a failed add-to-cart, see `invalid`).
 *   optional  "Add logo / motif": a low-emphasis text action with a plus.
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
        state === "optional" ? "border-transparent font-semibold text-fg-link hover:bg-surface-soft active:bg-surface-alt" : "border-line-input bg-surface text-fg hover:border-fg-secondary active:bg-surface-alt",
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
  <p className={cx("mt-1 truncate text-caption text-fg-secondary", className)} title={typeof children === "string" ? children : undefined}>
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

const DoneFooter = (close: () => void) => (
  <Button variant="primary" onClick={close}>
    Done
  </Button>
);

/** Ribbon colours and centre disc, with the product page's own pickers. Required. */
export function ColoursCell({ line, update, showErrors }: { line: QuickLine; update: Update; showErrors: boolean }) {
  const uid = useId().replace(/:/g, "");
  const p = productOf(line);
  const variant = p.variants.find((v) => v.id === line.variantId);
  const centre = p.centreColours.find((c) => c.id === line.centreId);
  const needsCentre = p.rules.centreColourRequired && !centre;
  const problem = !variant ? "Choose ribbon colours" : needsCentre ? "Choose a centre colour" : null;
  const invalid = showErrors && !!problem;
  const errId = `${uid}-err`;
  return (
    <div className="min-w-0">
      <Dialog
        title={`Colours for ${p.name}`}
        trigger={(open) => (
          <CellButton
            id={`colours-${line.key}`}
            state={variant ? "set" : "required"}
            invalid={invalid}
            describedBy={invalid ? errId : undefined}
            icon="palette"
            onClick={open}
            label={variant ? `Colours for ${p.name}: ${variant.name}${centre ? `, centre ${centre.name}` : ""}. Change` : `Choose colours for ${p.name}`}
          >
            {variant ? (
              <>
                <RosetteSwatch
                  spec={{
                    shape: p.art?.shape ?? "classic",
                    rings: variant.rings,
                    tails: [variant.rings[0], variant.rings[1], variant.rings[0]],
                    centre: centre?.ribbon ?? variant.previewCentre,
                  }}
                  className="h-8 w-8 flex-none"
                />
                <Value primary={variant.name} />
              </>
            ) : (
              "Choose colours"
            )}
          </CellButton>
        )}
        footer={DoneFooter}
      >
        <div className="grid gap-6">
          <VariantPicker name={`rc-${uid}`} variants={p.variants} value={line.variantId ?? ""} mode="variant" shape={p.art?.shape} onChange={(id) => update({ variantId: id })} />
          {p.centreColours.length ? <CentrePicker name={`cc-${uid}`} colours={p.centreColours} value={line.centreId} onChange={(id) => update({ centreId: id })} /> : null}
        </div>
      </Dialog>
      {variant && p.centreColours.length && !invalid ? <Note>{centre ? `Centre: ${centre.name}` : "Centre: not chosen"}</Note> : null}
      {invalid ? <CellError id={errId}>{problem}</CellError> : null}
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
          <CellButton state={logo ? "set" : "optional"} icon="plus" onClick={open} label={logo ? `Logo for ${p.name}: ${logo.label}, printed in ${printColourName(logo.colour)}. Change` : `Add logo or motif to ${p.name}`}>
            {logo ? (
              <>
                <LogoThumb logo={logo} />
                <Value primary={logo.label} />
              </>
            ) : (
              "Add logo / motif"
            )}
          </CellButton>
        )}
      />
      {logo ? <Note>{`Print: ${printColourName(logo.colour)}`}</Note> : null}
    </div>
  );
}

/** Printed texts, one per line. While the quantity follows the texts, saving them updates it. Optional. */
export function TextsCell({ line, update }: { line: QuickLine; update: Update }) {
  const id = useId();
  const p = productOf(line);
  const [draft, setDraft] = useState(line.texts.join("\n"));
  const count = line.texts.length;
  const draftCount = draft.split("\n").filter((t) => t.trim()).length;
  const willFollow = draftCount > 0 && (line.quantityFromTexts || line.texts.length === 0);
  return (
    <div className="min-w-0">
      <Dialog
        title={`Texts for ${p.name}`}
        description="Printed on the ribbon tail. Enter one text per rosette, for example a class name or a placing."
        trigger={(open) => (
          <CellButton
            state={count ? "set" : "optional"}
            icon="plus"
            label={count ? `Texts for ${p.name}: ${plural(count, "text")} added. Change` : `Add texts to ${p.name}`}
            onClick={() => {
              setDraft(line.texts.join("\n"));
              open();
            }}
          >
            {count ? <Value primary={`${plural(count, "text")} added`} /> : "Add texts"}
          </CellButton>
        )}
        footer={(close) => (
          <>
            <Button variant="outline" onClick={close}>
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                const texts = draft
                  .split("\n")
                  .map((t) => t.trim())
                  .filter(Boolean);
                update({
                  texts,
                  quantityFromTexts: texts.length > 0 && willFollow,
                  ...(willFollow ? { quantity: texts.length } : {}),
                });
                close();
              }}
            >
              Save texts
            </Button>
          </>
        )}
      >
        <Field id={id} label="Texts, one per line" help={`${plural(draftCount, "text")}. ${willFollow ? `The quantity will be set to ${draftCount}.` : `The quantity stays at ${line.quantity}, as you set it.`}`}>
          <Textarea id={id} rows={8} value={draft} onChange={(e) => setDraft(e.target.value)} placeholder={"Class 1 – Novice\nClass 2 – Elementary"} />
        </Field>
      </Dialog>
      {count ? <Note>{line.texts.slice(0, 2).join(", ") + (count > 2 ? ", …" : "")}</Note> : null}
    </div>
  );
}

/** Extras: tassel and ribbon cut. Optional; no extra price in the prototype catalogue. */
export function ExtrasCell({ line, update }: { line: QuickLine; update: Update }) {
  const id = useId();
  const p = productOf(line);
  const extras = extrasOf(line);
  const primary = extras.length === 1 ? extras[0]! : plural(extras.length, "extra") + " selected";
  return (
    <div className="min-w-0">
      <Dialog
        title={`Extras for ${p.name}`}
        trigger={(open) => (
          <CellButton state={extras.length ? "set" : "optional"} icon="plus" onClick={open} label={extras.length ? `Extras for ${p.name}: ${extras.join(", ")}. Change` : `Add extras to ${p.name}`}>
            {extras.length ? <Value primary={primary} /> : "Add extras"}
          </CellButton>
        )}
        footer={DoneFooter}
      >
        <div className="grid gap-5 sm:grid-cols-2">
          <Field id={`${id}-tassel`} label="Tassel">
            <Select id={`${id}-tassel`} value={line.tassel} onChange={(e) => update({ tassel: e.target.value as QuickLine["tassel"] })}>
              {TASSELS.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field id={`${id}-cut`} label="Ribbon cut" help="V-cut is standard.">
            <Select id={`${id}-cut`} value={line.cut} onChange={(e) => update({ cut: e.target.value as QuickLine["cut"] })}>
              {CUTS.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </Field>
        </div>
      </Dialog>
      {extras.length > 1 ? <Note>{extras.join(" · ")}</Note> : null}
    </div>
  );
}
