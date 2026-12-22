import type { Metadata } from "next";
import { Suspense } from "react";
import { ButtonLink, Skeleton } from "@/design-system";
import { media } from "@/content/media";
import { Eyebrow } from "@/concepts/concept-b/components/Eyebrow";
import { Photo } from "@/concepts/concept-b/components/Photo";
import { horseRosettesDescription } from "@/content/categoryDescriptions";
import { CategoryDescription } from "@/concepts/concept-b/listing/CategoryDescription";
import { HorseListing } from "@/concepts/concept-b/listing/HorseListing";
import { ListingBanner } from "@/concepts/concept-b/listing/ListingBanner";
import { BASE } from "@/concepts/concept-b/base";

export const metadata: Metadata = { title: "Horse rosettes" };

export default function HorseRosettesPage() {
  return (
    <div className="ds-container py-6 lg:py-8">
      <ListingBanner />

      <div className="mt-8">
        <Suspense fallback={<Skeleton className="h-96 w-full rounded-lg" />}>
          <HorseListing />
        </Suspense>
      </div>

      <CategoryDescription html={horseRosettesDescription} label="About horse rosettes" />

      {/* Custom-rosette cross-sell: navy panel, the workshop photo fading in from the right. */}
      <section aria-labelledby="custom-cta-title" className="ds-inverse relative isolate mt-14 overflow-hidden rounded-lg bg-surface-inverse text-fg-inverse">
        <div aria-hidden="true" className="absolute inset-y-0 right-0 hidden w-[42%] md:block lg:w-[45%] xl:w-[55%] [mask-image:linear-gradient(to_right,transparent,#000_55%)]">
          <Photo asset={media.workshopRosette} sizes="55vw" position="60% 60%" />
        </div>
        <div className="relative z-[1] grid max-w-[34rem] gap-4 p-5 sm:p-8 md:max-w-[22rem] lg:max-w-[34rem] lg:px-10 lg:py-9">
          <div>
            <Eyebrow tone="dark">Custom rosettes</Eyebrow>
            <h2 id="custom-cta-title" className="text-h3 text-fg-inverse">
              Looking for something unique?
            </h2>
            <p className="mt-2 text-body text-fg-inverse-muted">Create a rosette that matches your event, club or competition.</p>
          </div>
          <ButtonLink href={`${BASE}/design-your-own`} variant="accent" iconEnd="arrow-right" className="justify-self-start !px-4 sm:!px-5">
            Design your own rosette
          </ButtonLink>
        </div>
      </section>
    </div>
  );
}
