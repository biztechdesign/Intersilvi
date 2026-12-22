import type { Money, RosetteArtSpec } from "@/lib/commerce/types";

/**
 * Stock-product listing types. Platform-neutral: a headless commerce backend maps into these shapes through the
 * ListingRepository (repository.ts). Nothing in the UI depends on a vendor's API.
 */

/** Country collections from the client's reference. Whether they filter or link to separate pages is unconfirmed. */
export type CountryId = "se" | "en" | "no" | "dk" | "fi" | "de";

export interface CountryCollection {
  id: CountryId;
  /** Short code shown on the control, as in the client reference. */
  code: string;
  name: string;
}

export type HorseCategoryId = "dressage" | "show-jumping" | "clear-round" | "eventing" | "special";

export interface HorseCategory {
  id: HorseCategoryId;
  label: string;
}

/** A design (colour combination) of the same stock product. Choosing one previews it; it never changes the SKU or price. */
export interface ProductDesign {
  id: string;
  /** The colours named in text, e.g. "Blue / Yellow". */
  name: string;
  art: RosetteArtSpec;
}

export interface ListingProduct {
  id: string;
  name: string;
  slug: string;
  /** Detail page. Stock products are configured there (design, centre disc), not on the listing. */
  href: string;
  categoryId: HorseCategoryId;
  countries: CountryId[];
  /** Diameter and total length in cm. */
  diameterCm: number;
  lengthCm: number;
  /** Price excluding VAT. Same for every design of the product. */
  price: Money;
  /** True when `price` is the lowest price (designer products, or options that change the price): shown as "From". */
  priceFrom?: boolean;
  designs: ProductDesign[];
  /**
   * "stock": a ready-made product (primary action: Add to cart). "custom": a custom rosette model (primary action:
   * Design now, which opens the model page, never the designer). Always set from product data, never inferred from the name.
   */
  kind: ProductKind;
  /** Choices the customer must make before a stock product can be bought. The listing card can supply "design" only. */
  requiredOptions: ProductOption[];
  source: "synthetic" | "live-site";
}

export type ProductKind = "stock" | "custom";
export type ProductOption = "design" | "centre";

export type SortId = "recommended" | "price-asc" | "price-desc" | "name-asc";

export interface ListingQuery {
  country?: CountryId;
  categories: HorseCategoryId[];
  diameterMin?: number;
  diameterMax?: number;
  lengthMin?: number;
  lengthMax?: number;
  priceMin?: number;
  priceMax?: number;
  sort: SortId;
  page: number;
}

export interface ListingFacets {
  diameter: { min: number; max: number };
  length: { min: number; max: number };
  price: { min: number; max: number };
}
