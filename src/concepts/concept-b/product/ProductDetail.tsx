"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Alert, Breadcrumbs, Button, ButtonLink, Icon, Price, QuantityStepper, Skeleton, StateMessage, StockStatus, useToast } from "@/design-system";
import { cartAdapter } from "@/lib/cart/adapter";
import type { CartLine } from "@/lib/cart/types";
import type { RosetteArtSpec } from "@/lib/commerce/types";
import { formatMoney } from "@/lib/format";
import { lineTotal } from "@/lib/cart/totals";
import { applyPreviewState, parsePreviewState, type PreviewState } from "@/lib/product/preview";
import { productRepository } from "@/lib/product/repository";
import type { CentreColour, ProductPage, ProductVariant, StockProductDetail } from "@/lib/product/types";
import { BASE, HOME } from "../base";
import { PendingFact } from "../components/PendingFact";
import { CentrePicker, VariantPicker } from "./OptionPickers";
import { ProductMedia } from "./ProductMedia";
import { InfoTabs, LogoGuidance } from "./ProductInfo";
import { RelatedProducts } from "./RelatedProducts";

const LISTING = `${BASE}/horse-rosettes`;

function ProductDetailSkeleton() {
  return (
    <div role="status" aria-label="Loading product" className="grid gap-6">
      <Skeleton className="h-5 w-72 max-w-full" />
      <div className="grid gap-8 lg:grid-cols-12">
        <Skeleton className="aspect-square rounded-lg lg:col-span-7" />
        <div className="grid content-start gap-4 lg:col-span-5">
          <Skeleton className="h-10 w-3/4" />
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-8 w-32" />
          <Skeleton className="h-48 w-full rounded-lg" />
          <Skeleton className="h-11 w-full rounded-full" />
        </div>
      </div>
    </div>
  );
}

const firstAvailable = (variants: ProductVariant[], preferred?: string) =>
  variants.find((v) => v.id === preferred && v.available)?.id ?? variants.find((v) => v.available)?.id ?? variants[0]?.id ?? "";

function artFor(product: StockProductDetail, variant?: ProductVariant, centre?: CentreColour): RosetteArtSpec | undefined {
  if (!product.art || !variant) return undefined;
  const [a, b] = variant.rings;
  return { shape: product.art.shape, rings: [a, b], tails: [a, b, a], centre: centre?.ribbon ?? variant.previewCentre, centreLabel: product.art.centreLabel };
}

type AddState = { status: "idle" } | { status: "pending" } | { status: "added"; summary: string } | { status: "failed"; message: string };

/**
 * Stock horse rosette detail page. The server passes the product as `initial`, so its content is in the HTML; the
 * ProductRepository loads it again for a retry or a review state. The page keeps the choice (variant, centre disc,
 * quantity) in local state and adds it as ONE cart line through the existing cart adapter. The line id is derived from
 * the configuration, so the same choice adds to its line and any other choice becomes a new line. The logo/motif and
 * its print colour are chosen later, in the cart.
 */
export function ProductDetail({ slug, initial }: { slug: string; initial: ProductPage }) {
  /* ?design= and ?state= are read after mount (not with useSearchParams), so the static HTML holds the whole page once. */
  const [preview, setPreview] = useState<PreviewState>();
  const [designParam, setDesignParam] = useState<string | null>(null);
  useEffect(() => {
    const search = new URLSearchParams(window.location.search);
    setPreview(parsePreviewState(search.get("state")));
    setDesignParam(search.get("design"));
  }, []);

  const [page, setPage] = useState<ProductPage | null | undefined>(initial);
  const [failed, setFailed] = useState(false);
  const load = useCallback(() => {
    setFailed(false);
    setPage(undefined);
    if (preview === "loading") return;
    if (preview === "error") {
      setTimeout(() => setFailed(true), 450);
      return;
    }
    productRepository.getHorseRosette(slug).then((p) => setPage(p ? applyPreviewState(p, preview) : null), () => setFailed(true));
  }, [slug, preview]);
  useEffect(() => {
    if (preview) load();
  }, [load, preview]);

  if (failed)
    return (
      <StateMessage
        tone="error"
        title="We couldn't load this rosette"
        titleAs="h1"
        body="Check your connection and try again."
        action={
          <Button variant="primary" onClick={() => load()}>
            Try again
          </Button>
        }
      />
    );
  if (page === undefined) return <ProductDetailSkeleton />;
  if (page === null)
    return (
      <StateMessage
        icon="search"
        title="We couldn't find this rosette"
        titleAs="h1"
        body="It may have been renamed or removed from the range."
        action={<ButtonLink href={LISTING} variant="primary">Browse horse rosettes</ButtonLink>}
      />
    );
  return <ProductView key={`${page.product.id}-${designParam ?? ""}`} page={page} designParam={designParam} failAdd={preview === "add-fails"} />;
}

function ProductView({ page, designParam, failAdd }: { page: ProductPage; designParam: string | null; failAdd: boolean }) {
  const { product, related } = page;
  const { rules } = product;
  const toast = useToast();
  const [variantId, setVariantId] = useState(() => firstAvailable(product.variants, (designParam && product.designAliases?.[designParam]) || product.defaultVariantId));
  const [centreId, setCentreId] = useState<string | undefined>(rules.centreColourRequired ? undefined : product.defaultCentreColourId);
  const [quantity, setQuantity] = useState(rules.quantity.min);
  const [centreError, setCentreError] = useState<string>();
  const [add, setAdd] = useState<AddState>({ status: "idle" });
  const failNext = useRef(failAdd);

  const variant = product.variants.find((v) => v.id === variantId);
  const centre = product.centreColours.find((c) => c.id === centreId);
  const art = useMemo(() => artFor(product, variant, centre), [product, variant, centre]);
  const images = useMemo(() => product.images.filter((i) => !i.variantIds || i.variantIds.includes(variantId)), [product.images, variantId]);

  const unitPrice = (rules.variantChangesPrice && variant?.price) || product.price.unit;
  const vatNote = product.price.vat === "excl" ? "excl. VAT" : "incl. VAT";
  const canBuy = product.purchasable && !!unitPrice && !!variant?.available;

  const changed = () => add.status !== "pending" && setAdd({ status: "idle" });

  async function addToCart() {
    if (!variant || !unitPrice || add.status === "pending") return;
    if (product.centreColours.length > 0 && rules.centreColourRequired && !centre) {
      setCentreError("Choose a centre disc colour before adding to cart.");
      document.querySelector<HTMLInputElement>('input[name="centre-colour"]:not(:disabled)')?.focus();
      return;
    }
    setAdd({ status: "pending" });
    const sku = (rules.variantChangesSku && variant.sku) || product.articleNumber;
    const line: CartLine = {
      id: `pdp-${product.id}-${variant.id}${centre ? `-${centre.id}` : ""}`,
      quantity,
      unitPrice,
      configuration: { productId: product.id, variantId: variant.id, variantName: variant.name, centreColourId: centre?.id, centreColourName: centre?.name, sku },
      product: {
        articleNumber: sku,
        name: product.name,
        kind: "rosette",
        href: product.href,
        specs: [`Ø ${product.diameterCm} cm`, `Length ${product.lengthCm} cm`, ...(centre ? [`Centre disc: ${centre.name}`] : [])],
        variant: variant.name,
        art,
        acceptsLogo: rules.logo.accepted,
        logoShareable: rules.logo.accepted,
        minQuantity: rules.quantity.min,
        maxQuantity: rules.quantity.max,
      },
    };
    const result = failNext.current ? { ok: false as const, message: "We couldn't add this to your cart. Please try again." } : await cartAdapter.addLine(line);
    if (failNext.current) {
      failNext.current = false;
      await new Promise((r) => setTimeout(r, 450));
    }
    if (result.ok) {
      const summary = `${quantity} × ${product.name}, ${variant.name}${centre ? `, centre disc ${centre.name.toLowerCase()}` : ""}.`;
      setAdd({ status: "added", summary });
    } else setAdd({ status: "failed", message: result.message });
  }

  const crumbs = [
    { label: "Home", href: HOME },
    { label: "Horse rosettes", href: LISTING },
    { label: product.category.label, href: `${LISTING}?cat=${product.category.id}` },
    { label: product.name },
  ];

  return (
    <div className="grid gap-12 lg:gap-16">
      <div className="grid gap-5">
        <Breadcrumbs items={crumbs} />
        <div className="grid items-start gap-8 lg:grid-cols-12 lg:gap-10">
          <div className="min-w-0 lg:sticky lg:top-6 lg:col-span-7">
            <ProductMedia name={product.name} variantName={variant?.name ?? ""} images={images} art={art} />
          </div>

          <div className="grid min-w-0 content-start gap-6 lg:col-span-5">
            <div className="grid gap-3">
              <h1 className="max-w-heading text-h1">{product.name}</h1>
              {product.rating ? (
                <p className="ds-numeric text-body-sm text-fg-secondary">
                  <span className="font-semibold text-fg">{product.rating.average.toFixed(1)} out of 5</span> ({product.rating.count} {product.rating.count === 1 ? "review" : "reviews"})
                </p>
              ) : null}
              <p className="max-w-body text-body text-fg-secondary">{product.shortDescription}</p>
              <p className="ds-numeric text-body-sm text-fg-muted">
                Ø {product.diameterCm} cm · Length {product.lengthCm} cm · Item no: {(rules.variantChangesSku && variant?.sku) || product.articleNumber}
              </p>
            </div>

            <div className="grid gap-1">
              {unitPrice ? (
                <>
                  <Price price={unitPrice} size="lg" vatNote={vatNote} />
                  {quantity > 1 ? (
                    <p className="ds-numeric text-body-sm text-fg-secondary">
                      {formatMoney(lineTotal(unitPrice, quantity))} {vatNote} for {quantity}
                    </p>
                  ) : null}
                </>
              ) : (
                <Alert tone="warning" title="Price not available">
                  We can&apos;t show a price for this rosette right now, so it can&apos;t be added to the cart. Contact us for a quote.
                </Alert>
              )}
              {product.availability ? (
                <StockStatus
                  status={product.availability.status}
                  detail={product.availability.productionTime ? <PendingFact fact={product.availability.productionTime} /> : undefined}
                  className="mt-2"
                />
              ) : (
                <p className="mt-2 flex items-center gap-2 text-body-sm text-fg-secondary">
                  <Icon name="calendar" size={18} className="flex-none text-fg" />
                  <span>
                    <span className="font-semibold text-fg">Production time: 7 working days</span> (Monday–Friday)
                  </span>
                </p>
              )}
            </div>

            {!product.purchasable ? (
              <Alert tone="warning" title="Not available to order">
                This rosette can&apos;t be ordered at the moment. Browse the other horse rosettes or contact us.
              </Alert>
            ) : null}

            <VariantPicker
              variants={product.variants}
              shape={product.art?.shape}
              value={variantId}
              mode={rules.variantMode}
              onChange={(id) => {
                setVariantId(id);
                changed();
              }}
            />

            {product.centreColours.length > 0 ? (
              <CentrePicker
                colours={product.centreColours}
                value={centreId}
                error={centreError}
                onChange={(id) => {
                  setCentreId(id);
                  setCentreError(undefined);
                  changed();
                }}
              />
            ) : null}

            <div className="grid gap-4 border-t border-line pt-5">
              <div className="flex items-end gap-3 [&_label]:!text-sm [&_label]:!font-semibold [&_label]:!tracking-normal">
              <QuantityStepper
                id="pdp-quantity"
                label="Quantity"
                value={quantity}
                min={rules.quantity.min}
                max={rules.quantity.max}
                step={rules.quantity.step}
                onChange={(q) => {
                  setQuantity(q);
                  changed();
                }}
              />
              <Button variant="accent" iconStart="bag" className="min-w-0 flex-1" loading={add.status === "pending"} disabled={!canBuy} onClick={addToCart}>
                Add to cart
              </Button>
              </div>
              {!canBuy && product.purchasable && unitPrice && !variant?.available ? <p className="text-body-sm text-fg-muted">This colour combination is unavailable. Choose another one.</p> : null}
              <div aria-live="polite">
                {add.status === "added" ? (
                  <Alert
                    tone="success"
                    title="Added to your cart"
                    action={
                      <ButtonLink href={`${BASE}/cart`} variant="primary" size="sm" iconEnd="arrow-right">
                        View cart
                      </ButtonLink>
                    }
                  >
                    {add.summary} Add your logo in the cart.
                  </Alert>
                ) : null}
              </div>
              {add.status === "failed" ? (
                <Alert
                  tone="error"
                  title="Not added to your cart"
                  action={
                    <Button variant="outline" size="sm" onClick={addToCart}>
                      Try again
                    </Button>
                  }
                >
                  {add.message}
                </Alert>
              ) : null}
            </div>

            <LogoGuidance product={product} />
          </div>
        </div>
      </div>

      <InfoTabs product={product} />
      <RelatedProducts products={related} onAdded={(name, design) => toast.show({ title: "Added to cart", body: `${name}, ${design}. Prototype cart: kept in this browser tab only.` })} />
      {toast.node}
    </div>
  );
}
