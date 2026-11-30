import type { Metadata } from "next";
import { ButtonLink, Panel, Section } from "@/design-system";
import { about } from "@/content/about";
import { contact } from "@/content/site";
import { media } from "@/content/media";
import { Eyebrow } from "@/concepts/concept-b/components/Eyebrow";
import { Photo } from "@/concepts/concept-b/components/Photo";
import { IconBadge } from "@/concepts/concept-b/registration/parts";
import { PageHeader } from "@/concepts/concept-b/components/PageHeader";
import { HOME } from "@/concepts/concept-b/base";

export const metadata: Metadata = { title: about.seo.title, description: about.seo.description };

/**
 * About us: four sections, each with information the homepage does not carry.
 *   1 Hero      the company's origin as a single editorial statement, with a real product photograph.
 *   2 Story     the 1982 / 1992 / today history from the live About page.
 *   3 Practice  quality and reliability, in the company's own terms.
 *   4 Contact   one closing action.
 * Copy and image keys live in src/content/about.ts. Sections that need material we don't have (workshop stages,
 * people, customer process) are left out on purpose, not padded.
 */
export default function AboutPage() {
  const { hero, story, practice, cta } = about;
  return (
    <>
      <div className="ds-container pt-6 lg:pt-8">
        {/* Same header and banner height as the Horse rosettes listing; the crop is centred on the dogs' faces. */}
        <PageHeader
          crumbs={[{ label: "Home", href: HOME }, { label: "About us" }]}
          title="About us"
          titleId="about-title"
          description={hero.intro}
          image={media[hero.image.media]}
          position="50% 48%"
        />
      </div>

      <Section spacing="md" aria-labelledby="story-title">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:items-start lg:gap-12">
          <div className="relative aspect-[4/3] overflow-hidden rounded-lg bg-surface sm:aspect-[4/5]">
            <Photo asset={media[story.image.media]} sizes="(min-width: 1024px) 40vw, 100vw" position="50% 30%" />
          </div>
          <div>
            <Eyebrow>{story.eyebrow}</Eyebrow>
            <h2 id="story-title" className="max-w-[20ch] text-h2">
              {story.title}
            </h2>
            <ol className="relative mt-8 grid gap-4 pl-9 before:absolute before:bottom-6 before:left-[0.4375rem] before:top-6 before:w-px before:bg-line-strong">
              {story.chapters.map((c, i) => {
                const last = i === story.chapters.length - 1;
                return (
                  <li key={c.marker} className="relative">
                    <span
                      aria-hidden="true"
                      className={`absolute -left-9 top-6 h-4 w-4 rounded-full border-[3px] border-surface ${last ? "bg-brand-yellow" : "bg-surface-inverse"} shadow-[0_0_0_1px_rgb(var(--ds-color-line-strong))]`}
                    />
                    <div className={`rounded-lg border bg-surface p-5 ${last ? "border-brand-yellow" : "border-line"}`}>
                      <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
                        <span className="ds-numeric text-h3">{c.marker}</span>
                        <span className="rounded-full bg-surface-soft px-3 py-1 text-label text-fg">{c.label}</span>
                      </p>
                      <div className="mt-3 grid max-w-[62ch] gap-3 text-body text-fg-secondary">
                        {c.text.map((x) => (
                          <p key={x}>{x}</p>
                        ))}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
      </Section>

      <Section spacing="md" tone="alt" aria-labelledby="practice-title">
        <div className="grid items-end gap-4 lg:grid-cols-2 lg:gap-16">
          <div>
            <Eyebrow>{practice.eyebrow}</Eyebrow>
            <h2 id="practice-title" className="max-w-[24ch] text-h2">
              {practice.title}
            </h2>
          </div>
          <p className="max-w-[44ch] text-body text-fg-secondary">{practice.intro}</p>
        </div>
        <div className="mt-8 grid gap-5 md:grid-cols-2">
          {practice.columns.map((c) => (
            <Panel key={c.title} className="flex flex-col gap-5 sm:p-card-lg">
              <div className="flex items-start gap-4">
                <IconBadge icon={c.icon} size="lg" />
                <h3 className="pt-3 text-h4">{c.title}</h3>
              </div>
              <p className="max-w-[56ch] text-body text-fg-secondary">{c.text}</p>
            </Panel>
          ))}
        </div>

        {/* Same panel as the Horse rosettes listing: navy, the workshop photo fading in from the right. */}
        <section aria-labelledby="about-cta-title" className="ds-inverse relative isolate mt-8 overflow-hidden rounded-lg bg-surface-inverse text-fg-inverse">
          <div aria-hidden="true" className="absolute inset-y-0 right-0 hidden w-[42%] md:block lg:w-[45%] xl:w-[55%] [mask-image:linear-gradient(to_right,transparent,#000_55%)]">
            <Photo asset={media.workshopRosette} sizes="55vw" position="60% 60%" />
          </div>
          <div className="relative z-[1] grid max-w-[34rem] gap-4 p-5 sm:p-8 md:max-w-[22rem] lg:max-w-[34rem] lg:px-10 lg:py-9">
            <div>
              <Eyebrow tone="dark">Custom rosettes</Eyebrow>
              <h3 id="about-cta-title" className="text-h3 text-fg-inverse">
                {cta.title}
              </h3>
              <p className="mt-2 text-body text-fg-inverse-muted">{cta.body}</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <ButtonLink href={`mailto:${contact.email}`} variant="accent" iconEnd="arrow-right" className="!px-4 sm:!px-5">
                {cta.primary.label}
              </ButtonLink>
              <ButtonLink href={cta.secondary.href} variant="outline" inverse className="!px-4 sm:!px-5">
                {cta.secondary.label}
              </ButtonLink>
            </div>
          </div>
        </section>
      </Section>
    </>
  );
}
