"use client";

import { useState } from "react";
import { Field, SwatchGroup, TextInput, describedBy } from "@/design-system";
import { logoPrintColours, printColours } from "@/lib/cart/motifs";
import { fromHex, toHex } from "@/lib/logo/imageOps";
import type { PrintColourId } from "@/lib/cart/types";

/** How a logo prints: its original colours (CMYK), one colour from the picker, or a metallic. Every change is reported at once, so the preview follows. */
export function LogoPrintColour({ colour, custom, onColour, onCustom }: { colour: PrintColourId; custom: string; onColour: (id: PrintColourId) => void; onCustom: (hex: string) => void }) {
  const [hex, setHex] = useState(custom);
  const [error, setError] = useState<string>();
  return (
    <div className="grid gap-3">
      {/* Five short names on one row, so every choice (and the picker under it) is visible beside the preview. */}
      <div className="[&_fieldset>div]:gap-x-0.5 [&_label]:w-[3.25rem]">
        <SwatchGroup
          name="logo-print-colour"
          legend="Print colour"
          size="sm"
          value={colour}
          onChange={(id) => onColour(id as PrintColourId)}
          options={logoPrintColours.map((c) => ({ id: c.id, name: c.id === "custom" ? "Custom" : c.name, hex: custom, background: c.id === "custom" ? undefined : printColours.find((p) => p.id === c.id)?.swatch }))}
        />
      </div>
      <p className="text-caption text-fg-muted">
        {colour === "full-colour" ? "Original colours (CMYK), exactly as uploaded." : colour === "custom" ? "One colour of your choice." : `${logoPrintColours.find((c) => c.id === colour)?.name} metallic. Looks different on screen than in print.`}
      </p>
      {colour === "custom" ? (
        <div className="flex items-start gap-3">
          <label className="grid gap-1.5">
            <span className="text-label text-fg">Picker</span>
            <input
              type="color"
              value={custom.toLowerCase()}
              onChange={(e) => {
                const next = e.target.value.toUpperCase();
                setHex(next);
                setError(undefined);
                onCustom(next);
              }}
              className="h-11 w-14 cursor-pointer rounded-input border border-line-input bg-surface p-1"
            />
          </label>
          <Field id="logo-print-hex" label="Hex code" error={error} className="min-w-0 flex-1">
            <TextInput
              id="logo-print-hex"
              value={hex}
              spellCheck={false}
              autoCapitalize="characters"
              onChange={(e) => {
                setHex(e.target.value);
                const c = fromHex(e.target.value);
                if (!c) return;
                setError(undefined);
                onCustom(toHex(c));
              }}
              onBlur={() => setError(fromHex(hex) ? undefined : "Enter a colour like #1B1B1D.")}
              aria-invalid={error ? true : undefined}
              aria-describedby={describedBy("logo-print-hex", { error })}
            />
          </Field>
        </div>
      ) : null}
    </div>
  );
}
