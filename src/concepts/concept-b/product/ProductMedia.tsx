import { ImagePlaceholder, ProductGallery } from "@/design-system";
import { RosetteArt } from "@/components/art/RosetteArt";
import type { RosetteArtSpec } from "@/lib/commerce/types";
import type { ProductImage } from "@/lib/product/types";

/**
 * Product media. Real photos for the selected variant use the design-system gallery (thumbnails only when there is
 * more than one photo). Without photos, the rosette illustration of the current choice is drawn on the same stage,
 * scaled to the full height so the ribbon tails are never cropped. With neither, the missing-image state shows.
 */
export function ProductMedia({ name, variantName, images, art }: { name: string; variantName: string; images: ProductImage[]; art?: RosetteArtSpec }) {
  if (images.length > 0) return <ProductGallery images={images.map((i) => ({ src: i.src, alt: i.alt }))} productName={name} />;
  return (
    <figure className="m-0 grid gap-2">
      <div className="relative aspect-square overflow-hidden rounded-lg bg-surface-sunken sm:aspect-[4/3] lg:aspect-square">
        {art ? (
          <div className="absolute inset-0 grid place-items-center p-[6%]">
            <RosetteArt spec={art} label={`${name}, ${variantName}`} className="h-full w-auto max-w-full" />
          </div>
        ) : (
          <ImagePlaceholder label={name} />
        )}
      </div>
    </figure>
  );
}
