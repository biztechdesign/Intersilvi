import type { DataSource, Money, RibbonColourId, RosetteShape } from "@/lib/commerce/types";
import type { LogoSource } from "@/lib/cart/types";
import type { Unconfirmed } from "@/lib/content/types";
import type { Availability } from "@/design-system";
import type { ListingProduct } from "@/lib/listing/types";

/**
 * Stock product detail types (horse rosettes and other stock rosettes). Platform-neutral: a headless commerce backend
 * maps its product, variant and option data into these shapes through the ProductRepository (repository.ts).
 * Every business rule the client has not confirmed is a field here, never a constant in the UI.
 */

export interface ProductImage {
  id: string;
  src: string;
  alt: string;
  width?: number;
  height?: number;
  /** Variant ids this photo shows. Omitted: the photo applies to every variant. */
  variantIds?: string[];
}

/** A ribbon colour combination of the product. */
export interface ProductVariant {
  id: string;
  /** The colours named in text, e.g. "Blue / Yellow". Never shown by colour alone. */
  name: string;
  /** Pleated ring colours, outer to inner. The tails repeat them. */
  rings: [RibbonColourId, RibbonColourId];
  /** Centre colour used for the preview before a centre disc colour is chosen. */
  previewCentre: RibbonColourId;
  /** Own article number, only when the variant changes the SKU (see ProductRules.variantChangesSku). */
  sku?: string;
  /** Own unit price, only when the variant changes the price (see ProductRules.variantChangesPrice). */
  price?: Money;
  /** False when this combination cannot be ordered right now. */
  available: boolean;
  /** Separate product page, when variants are modelled as separate products (ProductRules.variantMode). */
  href?: string;
}

export interface CentreColour {
  id: string;
  name: string;
  /** Ribbon colour used to draw the disc in the preview. */
  ribbon: RibbonColourId;
  available: boolean;
}

export interface ProductPrice {
  /** Unit price. Null when the backend has no price for this market (the "price unavailable" state). */
  unit: Money | null;
  /** Whether `unit` includes VAT. The B2B store shows prices excluding VAT. */
  vat: "excl" | "incl";
}

export interface ProductSpec {
  label: string;
  value?: string;
}

export interface ProductRating {
  /** 0–5. */
  average: number;
  count: number;
}

export interface LogoRules {
  /** Whether the product takes a printed logo or motif at all. */
  accepted: boolean;
  /** Where the logo is chosen. Only "cart" exists today (the cart's logo/motif dialog). */
  chosenIn: "cart";
  /** Sources the cart offers for this product. Must match what the cart supports. */
  sources: LogoSource[];
}

export interface ProductRules {
  /** "variant": colour combinations are options of one product. "separate-product": each one has its own page. */
  variantMode: "variant" | "separate-product";
  variantChangesSku: boolean;
  variantChangesPrice: boolean;
  /** When true, the customer must pick a centre disc colour before adding to cart (nothing is preselected). */
  centreColourRequired: boolean;
  quantity: { min: number; max: number; step: number };
  logo: LogoRules;
}

export interface ProductAvailability {
  status: Availability;
  /** Production time from the backend. Unconfirmed values are shown as plain text. */
  productionTime?: Unconfirmed<string>;
}

export interface StockProductDetail {
  id: string;
  slug: string;
  name: string;
  /** Product-level article number (used when variants don't have their own). */
  articleNumber: string;
  href: string;
  category: { id: string; label: string };
  shortDescription: string;
  description: string[];
  /** Real product photos only. Empty: the page draws the rosette illustration of the selected variant. */
  images: ProductImage[];
  /** Drawing recipe for the illustration fallback. Omitted with no images: the missing-image state shows. */
  art?: { shape: RosetteShape; centreLabel?: string };
  variants: ProductVariant[];
  /** Listing design id → variant id, so a design chosen on a listing card (`?design=`) opens preselected. */
  designAliases?: Record<string, string>;
  defaultVariantId: string;
  /** Empty: the product has no centre disc choice and the picker is not shown. */
  centreColours: CentreColour[];
  /** Preselected centre colour. Ignored when ProductRules.centreColourRequired is true. */
  defaultCentreColourId?: string;
  price: ProductPrice;
  /** False: the whole product is unavailable (shown, but cannot be added). */
  purchasable: boolean;
  /** Omitted when the backend supplies no stock or production data. Never invented. */
  availability?: ProductAvailability;
  /** Omitted when there are no reviews. The rating row is not rendered without it. */
  rating?: ProductRating;
  diameterCm: number;
  lengthCm: number;
  /** Ribbon length and widths: not in the catalogue data yet, shown as plain text. */
  ribbonLength?: Unconfirmed<string>;
  ribbonWidths?: Unconfirmed<string>;
  specs: ProductSpec[];
  /** Delivery text for the Delivery tab, from the store's terms. */
  delivery: string[];
  rules: ProductRules;
  source: DataSource;
}

/** Related products reuse the listing card model, so the cards look and behave as on the listing. */
export type RelatedProduct = ListingProduct;

export interface ProductPage {
  product: StockProductDetail;
  related: RelatedProduct[];
}
