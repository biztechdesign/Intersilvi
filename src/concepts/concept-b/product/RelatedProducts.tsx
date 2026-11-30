"use client";

import { ButtonLink, SectionHeading } from "@/design-system";
import type { RelatedProduct } from "@/lib/product/types";
import { BASE } from "../base";
import { ListingCard } from "../listing/ListingCard";

/** Related horse rosettes: the listing's own card, so price, designs and actions behave exactly as on the listing. */
export function RelatedProducts({ products, onAdded }: { products: RelatedProduct[]; onAdded: (name: string, design: string) => void }) {
  return (
    <section aria-labelledby="related-title">
      <SectionHeading
        id="related-title"
        title="Related horse rosettes"
        action={
          <ButtonLink href={`${BASE}/horse-rosettes`} variant="outline" iconEnd="arrow-right">
            View all horse rosettes
          </ButtonLink>
        }
      />
      {products.length ? (
        <ul className="grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-6 xl:grid-cols-5 xl:gap-5">
          {products.map((p) => (
            <li key={p.id} className="min-w-0 [&:nth-child(5)]:hidden xl:[&:nth-child(5)]:block">
              <ListingCard product={p} onAdded={(prod, d) => onAdded(prod.name, d.name)} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-body text-fg-secondary">There are no related rosettes to show right now. Browse the full range of horse rosettes instead.</p>
      )}
    </section>
  );
}
