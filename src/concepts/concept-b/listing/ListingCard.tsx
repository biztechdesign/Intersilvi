"use client";

import Link from "next/link";
import { useState } from "react";
import { Button, ButtonLink, Price, WishlistButton, cx } from "@/design-system";
import { RosetteArt } from "@/components/art/RosetteArt";
import { RosetteSwatch } from "@/components/art/RosetteSwatch";
import { cartAdapter } from "@/lib/cart/adapter";
import type { CartLine } from "@/lib/cart/types";
import type { ListingProduct, ProductDesign, ProductOption } from "@/lib/listing/types";

/** Swatches shown before "+N": 3 on two-column phone grids, 4 from 640px. */
const MAX_THUMBS = 4;
const MOBILE_THUMBS = 3;
/** What a listing card can choose for the customer: the design, through its swatches. */
const PROVIDED: ProductOption[] = ["design"];

/** The cart line for a product with the card's chosen design. Used only when the configuration is complete. */
function toCartLine(p: ListingProduct, d: ProductDesign): CartLine {
  return {
    id: `listing-${p.id}-${d.id}`,
    quantity: 1,
    unitPrice: p.price,
    product: {
      articleNumber: p.id.toUpperCase(),
      name: p.name,
      kind: "rosette",
      href: p.href,
      specs: [`Ø ${p.diameterCm} cm`, `Length ${p.lengthCm} cm`],
      variant: d.name,
      art: d.art,
      acceptsLogo: true,
      logoShareable: true,
      minQuantity: 1,
      maxQuantity: 999,
    },
  };
}

/**
 * Stock/custom product card for listings. The picture is the selected design; the swatches preview the other designs of
 * the SAME product (picture only, never price). The primary action is chosen from the product's data:
 *   custom             -> "Design now": opens the model page (the designer is a separate step from there).
 *   stock, complete    -> "Add to cart": adds the line through the cart adapter (prototype store, nothing is sent anywhere).
 *   stock, incomplete  -> "Add to cart": opens the product page with the chosen design, to finish the missing options.
 * An incomplete configuration is never added. The wishlist heart is secondary and independent of the card link.
 */
export function ListingCard({ product, onAdded }: { product: ListingProduct; onAdded?: (p: ListingProduct, d: ProductDesign) => void }) {
  const [active, setActive] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const design = product.designs[active] ?? product.designs[0];
  const extra = product.designs.length - MAX_THUMBS;
  const extraMobile = product.designs.length - MOBILE_THUMBS;
  const complete = product.kind === "stock" && product.requiredOptions.every((o) => PROVIDED.includes(o));
  /* Carry the chosen design to the product page so the choice is not lost. */
  const detailHref = design && product.kind === "stock" ? `${product.href}?design=${design.id}` : product.href;

  async function add() {
    if (!design || busy) return;
    setBusy(true);
    setError(null);
    const r = await cartAdapter.addLine(toCartLine(product, design));
    setBusy(false);
    if (r.ok) onAdded?.(product, design);
    else setError(r.message);
  }

  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-md border border-line bg-surface transition-[box-shadow,border-color] duration-base ease-standard hover:border-line-strong hover:shadow-md has-[a:focus-visible]:outline has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-focus">
      <div className="relative aspect-square bg-surface-sunken">
        {design ? (
          <div className="absolute inset-0 grid place-items-center p-[10%]">
            <RosetteArt spec={design.art} label={`${product.name}, design ${design.name}`} className="h-full w-auto transition-transform duration-slow ease-emphasized motion-safe:group-hover:scale-media" />
          </div>
        ) : null}
        <div className="absolute right-2 top-2 z-[2]">
          <WishlistButton productName={product.name} />
        </div>
      </div>
      <div className="flex flex-1 flex-col p-3 sm:p-4">
        <h3 className="text-[0.9375rem] font-semibold leading-snug tracking-normal text-fg sm:text-base">
          <Link href={detailHref} className="no-underline after:absolute after:inset-0 after:z-[1] focus-visible:outline-none">
            {product.name}
          </Link>
        </h3>
        <p className="ds-numeric mt-1 text-[0.8125rem] leading-snug text-fg-secondary">
          Ø {product.diameterCm} cm · Length {product.lengthCm} cm
        </p>
        {product.designs.length > 1 ? (
          <div className="relative z-[2] mt-2.5 flex items-center gap-2" role="group" aria-label={`Designs for ${product.name}`}>
            {product.designs.slice(0, MAX_THUMBS).map((d, i) => (
              <button
                key={d.id}
                type="button"
                aria-label={`Preview design: ${d.name}`}
                aria-pressed={i === active}
                title={d.name}
                onClick={() => setActive(i)}
                className={cx(
                  "relative flex-none rounded-full transition-shadow duration-fast after:absolute after:-inset-1 after:content-[''] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus",
                  i >= MOBILE_THUMBS && "hidden sm:block",
                  i === active ? "shadow-[0_0_0_2px_rgb(var(--ds-color-surface)),0_0_0_4px_rgb(var(--ds-color-selected))]" : "hover:shadow-[0_0_0_2px_rgb(var(--ds-color-surface)),0_0_0_3px_rgb(var(--ds-color-line-strong))]",
                )}
              >
                <RosetteSwatch spec={d.art} className="h-8 w-8 sm:h-9 sm:w-9" />
              </button>
            ))}
            {extraMobile > 0 ? <span className="ds-numeric text-caption text-fg-secondary sm:hidden">+{extraMobile}</span> : null}
            {extra > 0 ? <span className="ds-numeric hidden text-caption text-fg-secondary sm:inline">+{extra}</span> : null}
          </div>
        ) : null}
        <div className="mt-auto pt-3">
          <Price price={product.price} from={product.priceFrom} className="[&>span:last-child]:!text-[1.0625rem] [&>span:last-child]:!font-bold [&>span:last-child]:!leading-tight" />
          <p className="mt-0.5 text-caption text-fg-secondary">Excl. VAT</p>
          {product.kind === "custom" ? (
            <ButtonLink href={product.href} variant="outline" size="md" block className="relative z-[2] mt-4 !px-3 !text-[0.8125rem] !font-semibold sm:!px-4 sm:!text-sm">
              Design now
            </ButtonLink>
          ) : complete ? (
            <Button variant="outline" size="md" block className="relative z-[2] mt-4 !px-3 !text-[0.8125rem] !font-semibold sm:!px-4 sm:!text-sm" loading={busy} onClick={add} aria-label={`Add ${product.name}, ${design?.name ?? ""}, to cart`}>
              Add to cart
            </Button>
          ) : (
            <ButtonLink href={detailHref} variant="outline" size="md" block className="relative z-[2] mt-4 !px-3 !text-[0.8125rem] !font-semibold sm:!px-4 sm:!text-sm">
              Add to cart
            </ButtonLink>
          )}
          {error ? (
            <p role="alert" className="mt-2 text-body-sm text-status-error">
              {error}
            </p>
          ) : null}
        </div>
      </div>
    </article>
  );
}
