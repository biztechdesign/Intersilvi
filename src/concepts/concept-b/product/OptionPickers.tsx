"use client";

import Link from "next/link";
import { SwatchGroup, cx } from "@/design-system";
import { ribbonHex } from "@/lib/commerce/mock/ribbons";
import { RosetteSwatch } from "@/components/art/RosetteSwatch";
import type { RosetteShape } from "@/lib/commerce/types";
import type { CentreColour, ProductVariant } from "@/lib/product/types";

const tileClass =
  "relative flex min-h-11 flex-col items-center justify-start gap-2 rounded-lg border px-2 py-3 text-center text-body-sm leading-snug text-fg transition-[border-color,background-color,box-shadow] duration-fast ease-standard";
const tileSelected = "border-selected bg-selected-surface font-semibold shadow-[0_0_0_1px_rgb(var(--ds-color-selected))]";
const tileIdle = "border-line bg-surface";

/** The variant as a rosette picture (its ring colours on the product's own shape), not a plain colour disc. */
function ComboDisc({ v, shape }: { v: ProductVariant; shape: RosetteShape }) {
  const [a, b] = v.rings;
  return <RosetteSwatch spec={{ shape, rings: [a, b], tails: [a, b, a], centre: v.previewCentre }} className="h-12 w-12" />;
}

/**
 * Ribbon colour combinations as tiles. In "variant" mode they are a native radio group (arrow keys move the choice);
 * in "separate-product" mode each tile links to its own product page. Every tile names its colours in text.
 */
export function VariantPicker({ variants, value, onChange, mode, shape = "classic", name = "ribbon-colours" }: { variants: ProductVariant[]; value: string; onChange: (id: string) => void; mode: "variant" | "separate-product"; shape?: RosetteShape; /** Radio group name: unique per picker when several share a page. */ name?: string }) {
  const selected = variants.find((v) => v.id === value);
  const legend = (
    <>
      Ribbon colours{selected ? <span className="font-normal text-fg-secondary">: {selected.name}</span> : null}
    </>
  );
  if (mode === "separate-product")
    return (
      <nav aria-label="Ribbon colours">
        <p className="mb-3 text-sm font-semibold text-fg">{legend}</p>
        <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4 xl:grid-cols-5">
          {variants.map((v) => (
            <li key={v.id}>
              <Link href={v.href ?? "#"} aria-current={v.id === value ? "page" : undefined} className={cx(tileClass, "no-underline", v.id === value ? tileSelected : cx(tileIdle, "hover:border-line-strong"))}>
                <ComboDisc v={v} shape={shape} />
                {v.name}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    );
  return (
    <fieldset className="m-0 min-w-0 border-0 p-0">
      <legend className="mb-3 p-0 text-sm font-semibold text-fg">{legend}</legend>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 xl:grid-cols-5">
        {variants.map((v) => {
          const checked = v.id === value;
          return (
            <label
              key={v.id}
              className={cx(
                tileClass,
                "has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-focus",
                v.available ? cx("cursor-pointer", !checked && "hover:border-line-strong") : "cursor-not-allowed text-fg-muted",
                checked ? tileSelected : tileIdle,
              )}
            >
              <input type="radio" name={name} value={v.id} checked={checked} disabled={!v.available} onChange={() => onChange(v.id)} className="sr-only" />
              <span className={cx("flex-none", !v.available && "opacity-50")}>
                <ComboDisc v={v} shape={shape} />
              </span>
              <span className="min-w-0">
                <span className={cx("block", !v.available && "line-through")}>{v.name}</span>
                {!v.available ? <span className="block text-caption">Unavailable</span> : null}
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

/** Centre disc colour: the design-system swatch group, with the chosen colour named in the legend and an inline error. */
export function CentrePicker({ colours, value, onChange, error, name = "centre-colour" }: { colours: CentreColour[]; value?: string; onChange: (id: string) => void; error?: string; /** Group name and id: unique per picker when several share a page. */ name?: string }) {
  const selected = colours.find((c) => c.id === value);
  return (
    <div id={name} className="grid gap-2 [&_legend]:!text-sm [&_legend]:!font-semibold [&_legend]:!tracking-normal">
      <SwatchGroup
        name={name}
        legend={selected ? `Centre disc colour: ${selected.name}` : "Centre disc colour"}
        options={colours.map((c) => ({ id: c.id, name: c.name, hex: ribbonHex(c.ribbon), disabled: !c.available }))}
        value={value ?? ""}
        onChange={onChange}
        showNames={false}
      />
      {error ? (
        <p id={`${name}-error`} role="alert" className="text-body-sm font-semibold text-status-error">
          {error}
        </p>
      ) : null}
    </div>
  );
}
