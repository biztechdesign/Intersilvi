"use client";

import { useId, useState, type ReactNode } from "react";
import { Button, Dialog, Field, Icon, Select, Textarea, cx, type IconName } from "@/design-system";
import { RosetteSwatch } from "@/components/art/RosetteSwatch";
import { motifs, printColourName } from "@/lib/cart/motifs";
import { LogoMotifDialog } from "../cart/LogoMotifDialog";
import { MotifGlyph } from "../cart/MotifGlyph";
import { CentrePicker, VariantPicker } from "../product/OptionPickers";
import { CUTS, TASSELS, extrasSummary, productOf, type QuickLine } from "./model";

type Update = (patch: Partial<QuickLine>) => void;

/** One cell control: a dashed "add" button while empty, a filled button showing the choice once set. */
function CellButton({ filled, invalid, icon, onClick, label, children }: { filled: boolean; invalid?: boolean; icon?: IconName; onClick: () => void; label: string; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className={cx(
        "flex min-h-11 w-full min-w-0 items-center gap-2.5 rounded-md border px-3 py-1.5 text-left text-body-sm transition-[border-color,background-color] duration-fast ease-standard focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus",
        filled ? "border-line-strong bg-surface text-fg hover:border-fg-secondary" : "border-dashed border-line-strong bg-surface-alt text-fg-secondary hover:border-fg-secondary hover:text-fg",
        invalid && "border-status-error",
      )}
    >
      {!filled && icon ? <Icon name={icon} size={18} className="flex-none" /> : null}
      {children}
    </button>
  );
}

const DoneFooter = (close: () => void) => (
  <Button variant="primary" onClick={close}>
    Done
  </Button>
);

/** Ribbon colours and centre disc for one line, with the same pickers as the product page. */
export function ColoursCell({ line, update, showErrors }: { line: QuickLine; update: Update; showErrors: boolean }) {
  const uid = useId().replace(/:/g, "");
  const p = productOf(line);
  const variant = p.variants.find((v) => v.id === line.variantId);
  const centre = p.centreColours.find((c) => c.id === line.centreId);
  const needsCentre = p.rules.centreColourRequired && !centre;
  const invalid = showErrors && (!variant || needsCentre);
  return (
    <div className="grid gap-1">
      <Dialog
        title={`Colours: ${p.name}`}
        trigger={(open) => (
          <CellButton filled={!!variant} invalid={invalid} icon="palette" onClick={open} label={variant ? `Change colours for ${p.name}: ${variant.name}` : `Choose colours for ${p.name}`}>
            {variant ? (
              <>
                <RosetteSwatch spec={{ shape: p.art?.shape ?? "classic", rings: variant.rings, tails: [variant.rings[0], variant.rings[1], variant.rings[0]], centre: centre?.ribbon ?? variant.previewCentre }} className="h-8 w-8" />
                <span className="min-w-0 leading-tight">
                  <span className="block truncate font-semibold">{variant.name}</span>
                  {p.centreColours.length ? <span className={cx("block truncate text-caption", centre ? "text-fg-secondary" : "text-status-error")}>{centre ? `Centre: ${centre.name}` : "Choose centre colour"}</span> : null}
                </span>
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
      {invalid ? <p className="text-caption font-semibold text-status-error">{!variant ? "Choose ribbon colours" : "Choose a centre colour"}</p> : null}
    </div>
  );
}

/** Logo or motif for one line: the cart's own dialog, so the choice carries over to the cart unchanged. */
export function LogoCell({ line, update }: { line: QuickLine; update: Update }) {
  const p = productOf(line);
  const logo = line.logo;
  const glyph = logo?.source === "motif" ? motifs.find((m) => m.id === logo.assetId)?.glyph : undefined;
  return (
    <LogoMotifDialog
      productName={p.name}
      applied={logo}
      onApply={(l) => update({ logo: l ?? undefined })}
      trigger={(open) => (
        <CellButton filled={!!logo} icon="plus" onClick={open} label={logo ? `Change logo for ${p.name}: ${logo.label}` : `Choose logo for ${p.name}`}>
          {logo ? (
            <>
              <span className="grid h-8 w-8 flex-none place-items-center overflow-hidden rounded-sm border border-line bg-surface">
                {logo.previewUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={logo.previewUrl} alt="" className="max-h-full max-w-full object-contain" />
                ) : (
                  <MotifGlyph glyph={glyph ?? "image"} size={22} />
                )}
              </span>
              <span className="min-w-0 leading-tight">
                <span className="block truncate font-semibold">{logo.label}</span>
                <span className="block truncate text-caption text-fg-secondary">{printColourName(logo.colour)}</span>
              </span>
            </>
          ) : (
            "Choose logo"
          )}
        </CellButton>
      )}
    />
  );
}

/** Printed texts: one per line in the box. The quantity can follow the number of texts. */
export function TextsCell({ line, update }: { line: QuickLine; update: Update }) {
  const id = useId();
  const p = productOf(line);
  const [draft, setDraft] = useState(line.texts.join("\n"));
  const count = line.texts.length;
  return (
    <Dialog
      title={`Texts: ${p.name}`}
      description="Printed on the ribbon tail. One text per rosette, for example a class name or placing."
      trigger={(open) => (
        <CellButton
          filled={count > 0}
          icon="pen"
          label={count ? `Edit texts for ${p.name}: ${count}` : `Add texts for ${p.name}`}
          onClick={() => {
            setDraft(line.texts.join("\n"));
            open();
          }}
        >
          {count ? (
            <span className="flex min-w-0 items-center gap-2">
              <span className="truncate font-semibold">Texts</span>
              <span className="ds-numeric grid h-6 min-w-6 place-items-center rounded-full bg-action-primary px-1.5 text-caption font-bold text-fg-inverse">{count}</span>
            </span>
          ) : (
            "Add texts"
          )}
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
              const texts = draft.split("\n").map((t) => t.trim()).filter(Boolean);
              /* With texts, the quantity follows them until the customer types a quantity of their own. */
              const follow = texts.length > 0 && (line.quantityFromTexts || line.texts.length === 0);
              update({ texts, quantityFromTexts: follow, ...(follow ? { quantity: texts.length } : {}) });
              close();
            }}
          >
            Save texts
          </Button>
        </>
      )}
    >
      <Field id={id} label="Texts, one per line" help={`${draft.split("\n").filter((t) => t.trim()).length} texts. The quantity is set to the number of texts; you can change it afterwards.`}>
        <Textarea id={id} rows={8} value={draft} onChange={(e) => setDraft(e.target.value)} placeholder={"Class 1 – Dressage Novice\nClass 2 – Dressage Elementary"} />
      </Field>
    </Dialog>
  );
}

/** Extras: tassel and ribbon cut. */
export function ExtrasCell({ line, update }: { line: QuickLine; update: Update }) {
  const id = useId();
  const p = productOf(line);
  const summary = extrasSummary(line);
  return (
    <div className="grid gap-1">
      <Dialog
        title={`Extras: ${p.name}`}
        trigger={(open) => (
          <CellButton filled={!!summary} icon="plus" onClick={open} label={summary ? `Change extras for ${p.name}: ${summary}` : `Choose extras for ${p.name}`}>
            {summary ? <span className="truncate font-semibold">Extras</span> : "Extras"}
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
          <Field id={`${id}-cut`} label="Ribbon cut">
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
      {summary ? <p className="truncate text-caption text-fg-secondary">{summary}</p> : null}
    </div>
  );
}
