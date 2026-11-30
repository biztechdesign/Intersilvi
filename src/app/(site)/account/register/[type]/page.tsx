import type { Metadata } from "next";
import { Breadcrumbs } from "@/design-system";
import { ACCOUNT_TYPES, flows, type AccountType } from "@/lib/auth/registration";
import { AUTH_ROUTES } from "@/lib/auth/config";
import { BASE, HOME } from "@/concepts/concept-b/base";
import { RegistrationFlow } from "@/concepts/concept-b/registration/RegistrationFlow";
import { RegistrationHelp } from "@/concepts/concept-b/registration/parts";

export const dynamicParams = false;
export const generateStaticParams = () => ACCOUNT_TYPES.map((type) => ({ type }));

interface Props {
  params: Promise<{ type: AccountType }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { type } = await params;
  return { title: `Create ${flows[type].crumb.toLowerCase()}` };
}

/** Registration flow for one account type: company, association or personal / kennel. */
export default async function RegisterFlowPage({ params }: Props) {
  const { type } = await params;
  return (
    <div className="ds-container grid gap-10 py-6 lg:py-8">
      <RegistrationFlow
        type={type}
        header={
          <Breadcrumbs
            items={[
              { label: "Home", href: HOME },
              { label: "Create account", href: `${BASE}${AUTH_ROUTES.register}` },
              { label: flows[type].crumb },
            ]}
          />
        }
      />
      <RegistrationHelp />
    </div>
  );
}
