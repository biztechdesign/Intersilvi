import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs, ButtonLink, Icon, Panel } from "@/design-system";
import { ACCOUNT_TYPES, chooser, flows } from "@/lib/auth/registration";
import { AUTH_ROUTES } from "@/lib/auth/config";
import { BASE, HOME } from "@/concepts/concept-b/base";
import {
  IconBadge,
  RegistrationHelp,
} from "@/concepts/concept-b/registration/parts";
import { RegisterGuide } from "@/concepts/concept-b/registration/RegisterGuide";

export const metadata: Metadata = { title: "Create an account" };

/**
 * Registration, step 1: choose the account type. Each card starts its own flow (/account/register/[type]).
 * Company and association flows first check whether the organisation already exists.
 */
export default function RegisterPage() {
  return (
    <div className="ds-container grid gap-8 py-6 lg:gap-10 lg:py-8">
      <Breadcrumbs
        items={[{ label: "Home", href: HOME }, { label: "Create account" }]}
      />
      {/* Same header as the Horse rosettes listing, without the banner: title left, description right. */}
      <div className="-mt-5 grid gap-3 md:grid-cols-[minmax(0,1fr)_minmax(0,28rem)] md:items-end md:gap-10 lg:-mt-6">
        <h1 className="text-h1">Create a new account</h1>
        <div className="max-w-[46ch] md:pb-1">
          <p className="text-body text-fg-secondary">
            Choose the type of account you want to create. We will guide you
            through the correct steps.
          </p>
          <p className="mt-1 text-body-sm text-fg-secondary">
            Already have an account?{" "}
            <Link
              href={`${BASE}${AUTH_ROUTES.login}`}
              className="-my-2.5 inline-flex min-h-11 items-center font-semibold text-fg-link"
            >
              Sign in
            </Link>
          </p>
          <div className="text-body-sm">
            <RegisterGuide />
          </div>
        </div>
      </div>

      <ul className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {ACCOUNT_TYPES.map((t) => {
          const c = chooser[t];
          return (
            <li key={t} className="flex">
              <Panel className="relative flex w-full flex-col gap-5 transition-[border-color,box-shadow] duration-fast hover:border-line-strong hover:shadow-md has-[a:focus-visible]:outline has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-focus sm:p-card-lg">
                <div className="flex items-start gap-4">
                  <IconBadge icon={flows[t].icon} size="lg" />
                  <h2 className="pt-3 text-h4">
                    <Link
                      href={`${BASE}/account/register/${t}`}
                      className="no-underline after:absolute after:inset-0 after:z-[1] after:content-[''] focus-visible:outline-none"
                    >
                      {c.title}
                    </Link>
                  </h2>
                </div>
                <p className="text-body text-fg-secondary">{c.body}</p>
                {c.check ? (
                  <p className="flex gap-2.5 text-body-sm text-fg-secondary">
                    <Icon
                      name="check-circle"
                      size={20}
                      className="flex-none text-status-success"
                    />
                    {c.check}
                  </p>
                ) : null}
                <ButtonLink
                  href={`${BASE}/account/register/${t}`}
                  variant="primary"
                  block
                  iconEnd="arrow-right"
                  className="relative z-[2] mt-auto"
                >
                  {c.cta}
                </ButtonLink>
              </Panel>
            </li>
          );
        })}
      </ul>

      <div className="grid gap-4 md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] md:items-stretch">
        <Panel padding="sm" className="flex h-full items-center gap-4">
          <IconBadge icon="info" />
          <p className="min-w-0 text-body-sm text-fg-secondary">
            <span className="font-semibold text-fg">Already registered?</span>{" "}
            If your company or association already has an account, you do not
            need to create it again. We will help you get connected as a user,
            so you can use its logos and order history and place orders on its
            behalf.
          </p>
        </Panel>
        <RegistrationHelp />
      </div>
    </div>
  );
}
