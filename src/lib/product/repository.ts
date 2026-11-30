import { horseProductDetails, relatedFor } from "./mock";
import type { ProductPage } from "./types";

/**
 * Product repository: the only thing the product page loads data through. This PROTOTYPE version returns mock data
 * after a short delay. A real storefront implements the same interface against its catalogue API.
 * Resolves to null when the product does not exist (the page shows its "not found" state).
 */
export interface ProductRepository {
  getHorseRosette(slug: string): Promise<ProductPage | null>;
}

export const productRepository: ProductRepository = {
  async getHorseRosette(slug) {
    await new Promise((r) => setTimeout(r, 450));
    const product = horseProductDetails.find((p) => p.slug === slug);
    return product ? structuredClone({ product, related: relatedFor(product) }) : null;
  },
};
