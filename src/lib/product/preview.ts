import type { ProductPage } from "./types";

/**
 * PROTOTYPE review states for the product page, chosen with `?state=` so every state can be checked in the browser.
 * Remove when the page is wired to a backend. Nothing here affects the default page.
 */
export const previewStates = ["loading", "error", "unavailable", "variant-unavailable", "no-image", "no-price", "add-fails", "no-related"] as const;
export type PreviewState = (typeof previewStates)[number];

export const parsePreviewState = (v: string | null): PreviewState | undefined => (previewStates as readonly string[]).includes(v ?? "") ? (v as PreviewState) : undefined;

export function applyPreviewState(page: ProductPage, state?: PreviewState): ProductPage {
  const { product } = page;
  switch (state) {
    case "unavailable":
      return { ...page, product: { ...product, purchasable: false, availability: { status: "out_of_stock" } } };
    case "variant-unavailable":
      return { ...page, product: { ...product, variants: product.variants.map((v, i) => (i === 1 || i === 4 ? { ...v, available: false } : v)) } };
    case "no-image":
      return { ...page, product: { ...product, images: [], art: undefined } };
    case "no-price":
      return { ...page, product: { ...product, price: { ...product.price, unit: null } } };
    case "no-related":
      return { ...page, related: [] };
    default:
      return page;
  }
}
