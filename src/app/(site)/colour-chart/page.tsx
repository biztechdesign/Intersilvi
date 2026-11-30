import type { Metadata } from "next";
import { ButtonLink } from "@/design-system";
import { media } from "@/content/media";
import { Eyebrow } from "@/concepts/concept-b/components/Eyebrow";
import { Photo } from "@/concepts/concept-b/components/Photo";
import { ColourChartBrowser } from "@/concepts/concept-b/components/ColourChartBrowser";
import { PageHeader } from "@/concepts/concept-b/components/PageHeader";
import { colourChart } from "@/content/colourChart";
import { HOME, BASE } from "@/concepts/concept-b/base";

export const metadata: Metadata = {
  title: "Colour chart",
  description: "Ribbon colours, patterns, metallic ribbon and tassels for Inter Silvi rosettes and sashes.",
};

/**
 * Colour chart: every swatch from the live colour chart, in the homepage's colour-card style (photo in one frame with the
 * name on a joined strip). Content lives in src/content/colourChart.ts. Print patterns are drawings, so they sit whole on a
 * plain tile instead of being cropped like the ribbon photographs.
 */
export default function ColourChartPage() {
  return (
    <>
      <div className="ds-container pt-6 lg:pt-8">
        <PageHeader
          crumbs={[{ label: "Home", href: HOME }, { label: "Colour chart" }]}
          title="Colour chart"
          description="Ribbon colours, patterns, metallic ribbon and tassels for our rosettes and sashes. Screen colours are indicative."
          image={media.eventTrophiesMedals}
          position="85% 72%"
        />
      </div>

      <div className="ds-container pb-12 pt-8 lg:pb-14">
        <ColourChartBrowser sections={colourChart} />
      </div>

      <div className="ds-container pb-section">
        {/* Same panel as the Horse rosettes listing: navy, the workshop photo fading in from the right. */}
        <section aria-labelledby="chart-cta-title" className="ds-inverse relative isolate overflow-hidden rounded-lg bg-surface-inverse text-fg-inverse">
          <div aria-hidden="true" className="absolute inset-y-0 right-0 hidden w-[42%] md:block lg:w-[45%] xl:w-[55%] [mask-image:linear-gradient(to_right,transparent,#000_55%)]">
            <Photo asset={media.workshopRosette} sizes="55vw" position="60% 60%" />
          </div>
          <div className="relative z-[1] grid max-w-[34rem] gap-4 p-5 sm:p-8 md:max-w-[22rem] lg:max-w-[34rem] lg:px-10 lg:py-9">
            <div>
              <Eyebrow tone="dark">Colour samples</Eyebrow>
              <h2 id="chart-cta-title" className="text-h3 text-fg-inverse">
                Want to see the colours in real life?
              </h2>
              <p className="mt-2 text-body text-fg-inverse-muted">Request a set of ribbon colour samples before you order.</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <ButtonLink href="/contact-us?type=samples" variant="accent" iconEnd="arrow-right" className="!px-4 sm:!px-5">
                Request samples
              </ButtonLink>
              <ButtonLink href={`${BASE}/design-your-own`} variant="outline" inverse className="!px-4 sm:!px-5">
                Design your own rosette
              </ButtonLink>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
