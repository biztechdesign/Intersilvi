import type { Metadata } from "next";
import { Suspense } from "react";
import { Skeleton } from "@/design-system";
import { media } from "@/content/media";
import { ContactBody } from "@/concepts/concept-b/contact/ContactBody";
import { PageHeader } from "@/concepts/concept-b/components/PageHeader";
import { HOME } from "@/concepts/concept-b/base";

export const metadata: Metadata = {
  title: "Contact us",
  description: "Send Inter Silvi a question about products, orders or delivery, or request a set of ribbon colour samples.",
};

/**
 * Contact us, built only for the two things customers come to do: ask a question, or request ribbon colour samples.
 * Compact hero, ONE selector, the chosen form, and direct contact details. Nothing else (no history, benefit strips or
 * second contact block: the homepage and About us carry those).
 */
export default function ContactPage() {
  return (
    <div className="ds-container py-6 lg:py-8">
      <PageHeader
        crumbs={[{ label: "Home", href: HOME }, { label: "Contact us" }]}
        title="Contact us"
        description="We are here to help with your questions, orders and special requests. You can also request ribbon colour samples, to see the colours in real life before you place your order."
        image={media.workshopRosette}
        position="50% 45%"
      />

      <div className="mt-8">
        <Suspense fallback={<Skeleton className="h-96 w-full rounded-lg" />}>
          <ContactBody />
        </Suspense>
      </div>
    </div>
  );
}
