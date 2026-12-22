import type { Metadata } from "next";
import { Breadcrumbs, Price } from "@/design-system";
import { horseProducts } from "@/lib/listing/mock";
import { ButtonLink } from "@/concepts/concept-b/components/Button";
import { BASE, HOME } from "@/concepts/concept-b/base";
import { stubSlugs } from "@/lib/stubSlugs";
import { QueryFilters } from "./QueryFilters";

export const dynamicParams = false;
export const generateStaticParams = () => stubSlugs();

interface StubProps {
  params: Promise<{ slug: string[] }>;
}

function titleFrom(slug: string[]): string {
  const words = (slug.at(-1) ?? "").replace(/-/g, " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}

export async function generateMetadata({ params }: StubProps): Promise<Metadata> {
  const { slug } = await params;
  return { title: titleFrom(slug) };
}

/**
 * Catch-all for links that lead outside this phase: categories, the model listing and designer, cart, account, legal pages.
 * The rosette journey is Homepage, Model listing, Product detail, then the separate designer.
 */
export default async function StubPage({ params }: StubProps) {
  const { slug } = await params;
  const isDesign = slug[0] === "design-your-own";
  const product = horseProducts.find((p) => p.href === `/${slug.join("/")}`);
  /* Parent levels that have a page of their own, e.g. Home > Sport awards > Medals. */
  const pages = new Set([...stubSlugs().map((s) => s.slug.join("/")), "horse-rosettes"]);
  const parents = slug.slice(0, -1).flatMap((_, i) => {
    const path = slug.slice(0, i + 1);
    return pages.has(path.join("/")) ? [{ label: titleFrom(path), href: `${BASE}/${path.join("/")}` }] : [];
  });
  return (
    <section aria-labelledby="stub-title" className="ds-container grid min-h-[60vh] content-start justify-items-start gap-5 py-6 lg:py-8">
      <Breadcrumbs items={[{ label: "Home", href: HOME }, ...parents, { label: titleFrom(slug) }]} />
      <p className="text-label text-fg-muted [overflow-wrap:anywhere]">
        {BASE}/{slug.join("/")}
      </p>
      <h1 id="stub-title" className="text-h2">
        {titleFrom(slug)}
      </h1>
      {product ? <Price price={product.price} from={product.priceFrom} size="lg" vatNote="excl. VAT" /> : null}
      <p className="max-w-[52ch] text-lead text-fg-secondary">
        {isDesign
          ? "The model listing lives here: choose a rosette model, open its detail page, then start the designer. This flow is outside the scope of the homepage prototype."
          : "This page isn't part of the homepage prototype. The link is here so the navigation and journeys can be reviewed."}
      </p>
      <QueryFilters />
      <ButtonLink href={HOME}>Back to the homepage</ButtonLink>
    </section>
  );
}
