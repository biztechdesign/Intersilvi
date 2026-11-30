"use client";

import Link from "next/link";
import { SwatchGroup, cx } from "@/design-system";
import { ribbonHex } from "@/lib/commerce/mock/ribbons";
import type { CentreColour, ProductVariant } from "@/lib/product/types";

const tileClass =
  "relative flex min-h-11 flex-col items-center justify-start gap-2 rounded-lg border px-2 py-3 text-center text-body-sm leading-snug text-fg transition-[border-color,background-color,box-shadow] duration-fast ease-standard";
const tileSelected = "border-selected bg-selected-surface font-semibold shadow-[0_0_0_1px_rgb(var(--ds-color-selected))]";
const tileIdle = "border-line bg-surface";

function ComboDisc({ v }: { v: ProductVariant }) {
  return (
    <span
      aria-hidden="true"
      className="block h-10 w-10 flex-none rounded-full shadow-[inset_0_0_0_1px_rgb(var(--ds-color-line-strong))]"
      style={{ background: `linear-gradient(135deg, ${ribbonHex(v.rings[0])} 50%, ${ribbonHex(v.rings[1])} 50%)` }}
    />
  );
}

/**
 * Ribbon colour combinations as tiles. In "variant" mode they are a native radio group (arrow keys move the choice);
 * in "separate-product" mode each tile links to its own product page. Every tile names its colours in text.
 */
export function VariantPicker({ variants, value, onChange, mode }: { variants: ProductVariant[]; value: string; onChange: (id: string) => void; mode: "variant" | "separate-product" }) {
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
                <ComboDisc v={v} />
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
              <input type="radio" name="ribbon-colours" value={v.id} checked={checked} disabled={!v.available} onChange={() => onChange(v.id)} className="sr-only" />
              <span className={cx("flex-none", !v.available && "opacity-50")}>
                <ComboDisc v={v} />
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
export function CentrePicker({ colours, value, onChange, error }: { colours: CentreColour[]; value?: string; onChange: (id: string) => void; error?: string }) {
  const selected = colours.find((c) => c.id === value);
  return (
    <div id="centre-colour" className="grid gap-2 [&_legend]:!text-sm [&_legend]:!font-semibold [&_legend]:!tracking-normal">
      <SwatchGroup
        name="centre-colour"
        legend={selected ? `Centre disc colour: ${selected.name}` : "Centre disc colour"}
        options={colours.map((c) => ({ id: c.id, name: c.name, hex: ribbonHex(c.ribbon), disabled: !c.available }))}
        value={value ?? ""}
        onChange={onChange}
        showNames={false}
      />
      {error ? (
        <p id="centre-colour-error" role="alert" className="text-body-sm font-semibold text-status-error">
          {error}
        </p>
      ) : null}
    </div>
  );
}
