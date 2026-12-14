"use client";

import Link from "next/link";
import { Fragment, useState } from "react";
import { Alert, Button, Icon, QuantityStepper, cx } from "@/design-system";
import { RosetteArt } from "@/components/art/RosetteArt";
import { formatMoney } from "@/lib/format";
import { lineTotal } from "@/lib/cart/totals";
import type { AppliedLogo, CartLine } from "@/lib/cart/types";
import { LogoMotifDialog } from "./LogoMotifDialog";
import { MotifGlyph } from "./MotifGlyph";
import { motifs } from "@/lib/cart/motifs";

interface Props {
  line: CartLine;
  pending: boolean;
  error?: string;
  editHref: string;
  /** Other lines that would take this line's logo/motif with "Apply to all". 0 hides the action. */
  matchingOthers: number;
  onQuantity: (q: number) => void;
  onRetry: () => void;
  onRemove: () => void;
  onLogo: (logo: AppliedLogo | null) => void;
  onApplyLogoToAll: () => void;
}

function LogoThumb({ logo }: { logo: AppliedLogo }) {
  /* A saved or uploaded logo shows its real artwork. An object URL does not survive a reload, so a failed image falls back to a neutral mark. */
  const [broken, setBroken] = useState(false);
  const glyph = logo.source === "motif" ? motifs.find((m) => m.id === logo.assetId)?.glyph : undefined;
  return (
    <span className="grid h-12 w-12 flex-none place-items-center overflow-hidden rounded-full border border-line bg-surface">
      {logo.previewUrl && !broken ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={logo.previewUrl} alt={`Artwork: ${logo.label}`} onError={() => setBroken(true)} className="h-[72%] w-[72%] object-contain" />
      ) : (
        <MotifGlyph glyph={glyph ?? "image"} size={28} />
      )}
    </span>
  );
}

/**
 * One cart line. The logo/motif row appears only for products that take printing (product.acceptsLogo), so trophies and
 * medals show no irrelevant controls. Logos print in full colour (CMYK) as supplied, so there is no colour choice.
 * All state belongs to the line id, set by the cart page.
 */
export function CartLineCard({ line, pending, error, editHref, matchingOthers, onQuantity, onRetry, onRemove, onLogo, onApplyLogoToAll }: Props) {
  const { product } = line;
  const total = lineTotal(line.unitPrice, line.quantity);
  const logo = line.logo;
  return (
    <li>
      <article aria-label={product.name} aria-busy={pending || undefined} className={cx("rounded-lg border border-line bg-surface p-4 transition-opacity duration-fast sm:p-5", pending && "opacity-80")}>
        {/*
         * Four top-aligned columns when the card is wide enough (768–1023px, where the cart is one column, and 1280px+):
         * image | details | quantity | price. Where it is narrower (phones, and 1024–1279px beside the summary) quantity and
         * price share a row under the details, quantity left and price right. Everything aligns to the top of the image.
         */}
        <div className="grid grid-cols-[4.5rem_minmax(0,1fr)] items-start gap-x-4 gap-y-3 sm:grid-cols-[6rem_minmax(0,1fr)] sm:gap-x-5 md:grid-cols-[6rem_minmax(0,1.3fr)_minmax(9.25rem,1fr)_auto] md:gap-x-6 lg:grid-cols-[6rem_minmax(0,1fr)] lg:gap-x-5 xl:grid-cols-[6rem_minmax(0,1.3fr)_minmax(9.25rem,1fr)_auto] xl:gap-x-6">
          <div className="relative grid aspect-square w-full place-items-center overflow-hidden rounded-md bg-surface-sunken p-2">
            {product.art ? <RosetteArt spec={product.art} label={`${product.name}, ${product.variant ?? ""}`} className="h-full w-auto" /> : <Icon name="trophy" size={40} className="text-fg-muted" />}
          </div>

          <div className="min-w-0">
            <h3 className="text-card-title leading-tight">
              <Link href={product.href} className="no-underline hover:underline">
                {product.name}
              </Link>
            </h3>
            <p className="mt-1 text-body-sm text-fg-secondary">
              <span className="ds-numeric whitespace-nowrap text-fg-muted">Item no. {product.articleNumber}</span>
              {[...product.specs, product.variant].filter(Boolean).map((s) => (
                /* Each spec stays whole; the plain space before it is where a line may break. */
                <Fragment key={s}>
                  {" "}
                  <span className="whitespace-nowrap">
                    <span aria-hidden="true" className="pr-1.5 text-fg-muted">
                      ·
                    </span>
                    {s}
                  </span>
                </Fragment>
              ))}
            </p>
            <div className="mt-1 flex items-center gap-4">
              <Link href={editHref} className="inline-flex min-h-11 items-center gap-1.5 text-body-sm font-semibold text-fg-link no-underline hover:underline">
                <Icon name="pen" size={16} />
                Edit
              </Link>
              <button type="button" onClick={onRemove} className="inline-flex min-h-11 items-center gap-1.5 text-body-sm font-semibold text-fg-link hover:underline">
                <Icon name="trash" size={16} />
                Remove
              </button>
            </div>
          </div>

          {/* A row of its own when narrow; "contents" at md and xl so quantity and price become grid columns 3 and 4. */}
          <div className="col-span-2 flex items-start justify-between gap-4 sm:col-span-1 sm:col-start-2 md:contents lg:col-start-2 lg:flex xl:contents">
            <fieldset disabled={pending} className="m-0 min-w-0 border-0 p-0 md:justify-self-center lg:justify-self-auto xl:justify-self-center">
              <QuantityStepper label={`Quantity, ${product.name}`} hideLabel value={line.quantity} min={product.minQuantity} max={product.maxQuantity} onChange={onQuantity} />
            </fieldset>
            <div className="text-right md:min-w-[6.5rem] lg:min-w-0 xl:min-w-[6.5rem]">
              <p className="ds-numeric whitespace-nowrap text-body-sm text-fg-muted">{formatMoney(line.unitPrice)} each</p>
              <p className="ds-numeric text-price text-fg">{formatMoney(total)}</p>
              <p className="text-caption text-fg-muted">Excl. VAT</p>
            </div>
          </div>
        </div>

        {error ? (
          <Alert
            tone="error"
            className="mt-4"
            action={
              <Button variant="outline" size="sm" onClick={onRetry}>
                Try again
              </Button>
            }
          >
            {error}
          </Alert>
        ) : null}

        {product.acceptsLogo ? (
          /*
           * One compact row when it fits: label, artwork, actions. The artwork keeps a minimum width, so when the row is
           * narrow (phones, and the cart column at 1024–1279px) the actions move together to the next line instead of
           * squeezing the name. On phones the actions take their own line, with "Apply to …" last so it never sits alone.
           */
          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-line pt-3">
            <p className="w-28 flex-none text-label text-fg">Logo / motif</p>
            {logo ? (
              <>
                <div className="flex min-w-[11rem] flex-1 items-center gap-3">
                  <LogoThumb logo={logo} />
                  <div className="min-w-0">
                    <p className="truncate text-body-sm font-semibold text-fg">{logo.label}</p>
                    <p className="whitespace-nowrap text-caption text-fg-muted">Full colour print (CMYK)</p>
                  </div>
                </div>
                <div className="flex w-full flex-wrap items-center gap-x-4 sm:ml-auto sm:w-auto sm:flex-none">
                  {matchingOthers > 0 ? (
                    <button type="button" onClick={onApplyLogoToAll} className="order-last inline-flex min-h-11 items-center gap-1.5 whitespace-nowrap text-body-sm font-semibold text-fg-link hover:underline sm:order-none">
                      <Icon name="copy" size={16} />
                      Apply to {matchingOthers} matching {matchingOthers === 1 ? "item" : "items"}
                      <span className="sr-only">: use {logo.label} on the other rosettes in your cart</span>
                    </button>
                  ) : null}
                  <LogoMotifDialog
                    productName={product.name}
                    applied={logo}
                    onApply={onLogo}
                    trigger={(open) => (
                      <button type="button" onClick={open} className="inline-flex min-h-11 items-center gap-1.5 text-body-sm font-semibold text-fg-link hover:underline">
                        <Icon name="upload" size={16} />
                        Change<span className="sr-only"> logo or motif</span>
                      </button>
                    )}
                  />
                  <button type="button" onClick={() => onLogo(null)} className="inline-flex min-h-11 items-center gap-1.5 text-body-sm font-semibold text-fg-link hover:underline">
                    <Icon name="trash" size={16} />
                    Remove<span className="sr-only"> logo or motif</span>
                  </button>
                </div>
              </>
            ) : (
              <>
                <p className="min-w-[12rem] flex-1 text-body-sm text-fg-muted">Add a logo or motif to print on the centre disc.</p>
                <LogoMotifDialog
                  productName={product.name}
                  onApply={onLogo}
                  trigger={(open) => (
                    <Button variant="outline" iconStart="image" onClick={open}>
                      Choose logo / motif
                    </Button>
                  )}
                />
              </>
            )}
          </div>
        ) : null}
      </article>
    </li>
  );
}
