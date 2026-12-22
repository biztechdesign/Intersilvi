import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { horseProductDetails, relatedFor } from "@/lib/product/mock";
import { ProductDetail } from "@/concepts/concept-b/product/ProductDetail";

export const dynamicParams = false;
export const generateStaticParams = () => horseProductDetails.map((p) => ({ slug: p.slug }));

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  return { title: horseProductDetails.find((p) => p.slug === slug)?.name ?? "Horse rosette" };
}

export default async function HorseRosettePage({ params }: Props) {
  const { slug } = await params;
  const product = horseProductDetails.find((p) => p.slug === slug);
  if (!product) notFound();
  const page = { product, related: relatedFor(product) };
  return (
    <div className="ds-container py-6 lg:py-8">
      <ProductDetail key={slug} slug={slug} initial={page} />
    </div>
  );
}
