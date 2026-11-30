import { Breadcrumbs } from "@/design-system";
import type { MediaAsset } from "@/content/media";
import { Photo } from "./Photo";

/**
 * Page header shared with the Horse rosettes listing: breadcrumb, then the title on the left and the intro on the
 * right, then a slim banner photo (about 190px tall on desktop).
 */
export function PageHeader({
  crumbs,
  title,
  description,
  image,
  position,
  titleId,
  bannerClassName = "h-36 sm:h-44 lg:h-48",
}: {
  crumbs: { label: string; href?: string }[];
  title: string;
  description: string;
  image: MediaAsset;
  position?: string;
  titleId?: string;
  /** Aspect-ratio classes for the photo. The default is the listing's panoramic crop; pass the photo's own ratio to show it whole. */
  bannerClassName?: string;
}) {
  return (
    <header>
      <Breadcrumbs items={crumbs} />
      <div className="mt-3 grid gap-3 md:grid-cols-[minmax(0,1fr)_minmax(0,28rem)] md:items-end md:gap-10">
        <h1 id={titleId} className="text-h1">
          {title}
        </h1>
        <p className="max-w-[46ch] text-body text-fg-secondary md:pb-1">{description}</p>
      </div>
      <div className={`relative mt-4 overflow-hidden rounded-md bg-surface-sunken ${bannerClassName}`}>
        <Photo asset={image} sizes="(min-width: 1280px) 1240px, 100vw" position={position} priority />
      </div>
    </header>
  );
}
