import type { Metadata } from "next";
import { Suspense } from "react";
import { horseProductDetails } from "@/lib/product/mock";
import { ProductDetail, ProductDetailSkeleton } from "@/concepts/concept-b/product/ProductDetail";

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
  return (
    <div className="ds-container py-6 lg:py-8">
      <Suspense fallback={<ProductDetailSkeleton />}>
        <ProductDetail slug={slug} />
      </Suspense>
    </div>
  );
}
