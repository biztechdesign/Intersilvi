import { Breadcrumbs, Icon } from "@/design-system";
import { media } from "@/content/media";
import { HOME } from "../base";
import { Photo } from "../components/Photo";

/**
 * Category header (no outer card): breadcrumb, then the title on the left and the intro on the right, then the supplied
 * horse banner photo with a "Fast delivery" pill on its lower right. The photo is shown at its own 3:1 shape from tablet
 * up and as a 2:1 crop on phones.
 */
export function ListingBanner() {
  return (
    <header>
      <Breadcrumbs items={[{ label: "Home", href: HOME }, { label: "Horse rosettes" }]} />
      <div className="mt-3 grid gap-3 md:grid-cols-[minmax(0,1fr)_minmax(0,28rem)] md:items-end md:gap-10">
        <h1 className="text-h1">Horse Rosettes</h1>
        <p className="max-w-[46ch] text-body text-fg-secondary md:pb-1">Ready-made horse rosettes for fast and easy ordering. Find the rosette model and simply add your logo in the cart.</p>
      </div>

      <div className="relative mt-4 aspect-[2/1] overflow-hidden rounded-md bg-surface-sunken sm:aspect-[3/1]">
        <Photo asset={media.bannerHorseRosettes} sizes="(min-width: 1280px) 1240px, 100vw" position="75% 40%" priority />
        <p className="absolute bottom-3 right-3 inline-flex items-center gap-2.5 rounded-full bg-surface py-1.5 pl-1.5 pr-4 text-body-sm font-bold text-fg shadow-md sm:bottom-4 sm:right-4">
          <span aria-hidden="true" className="grid h-8 w-8 flex-none place-items-center rounded-full bg-brand-yellow text-fg-on-accent">
            <Icon name="truck" size={18} />
          </span>
          Fast delivery on stock rosettes
        </p>
      </div>
    </header>
  );
}
