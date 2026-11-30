import type { ReactNode } from "react";
import { Icon, Panel, cx, type IconName } from "@/design-system";
import { contact } from "@/content/site";

/**
 * Presentation pieces shared by every registration screen. No form state lives here.
 */

/** Round icon well used beside panel headings. Tones map to semantic surfaces only. */
export function IconBadge({ icon, tone = "soft", size = "md" }: { icon: IconName; tone?: "soft" | "success" | "warning" | "info"; size?: "md" | "lg" }) {
  return (
    <span
      aria-hidden="true"
      className={cx(
        "grid flex-none place-items-center rounded-full",
        size === "lg" ? "h-14 w-14" : "h-11 w-11",
        {
          soft: "bg-surface-soft text-fg",
          success: "bg-status-success-surface text-status-success",
          warning: "bg-status-warning-surface text-status-warning",
          info: "bg-status-info-surface text-status-info",
        }[tone],
      )}
    >
      <Icon name={icon} size={size === "lg" ? 28 : 22} />
    </span>
  );
}

/** Panel heading: icon well, title and one supporting line. */
export function PanelHeading({ icon, title, body, tone, as: Tag = "h2", id }: { icon: IconName; title: string; body?: ReactNode; tone?: "soft" | "success" | "warning" | "info"; as?: "h2" | "h3"; id?: string }) {
  return (
    <div className="flex items-start gap-4">
      <IconBadge icon={icon} tone={tone} />
      <div className="min-w-0 pt-0.5">
        <Tag id={id} className="text-h5">
          {title}
        </Tag>
        {body ? <div className="mt-1 text-body-sm text-fg-secondary">{body}</div> : null}
      </div>
    </div>
  );
}

/** Quiet explanatory note (filled panel with an icon), e.g. "Why are we checking this?". */
export function InfoNote({ icon = "info", title, children, tone = "soft" }: { icon?: IconName; title: string; children: ReactNode; tone?: "soft" | "warning" }) {
  return (
    <Panel variant="filled" className={cx("flex gap-4", tone === "warning" && "!bg-status-warning-surface")}>
      <span aria-hidden="true" className={cx("mt-0.5 flex-none", tone === "warning" ? "text-status-warning" : "text-fg")}>
        <Icon name={icon} size={24} />
      </span>
      <div className="min-w-0">
        <h2 className="text-h6">{title}</h2>
        <div className="mt-1 text-body-sm text-fg-secondary">{children}</div>
      </div>
    </Panel>
  );
}

/** Page title block for a registration screen. The h1 takes focus when the step changes. */
export function ScreenHeading({ title, intro, align = "start", headingRef }: { title: string; intro?: ReactNode; align?: "start" | "center"; headingRef?: React.Ref<HTMLHeadingElement> }) {
  return (
    <header className={cx("grid gap-3", align === "center" && "justify-items-center text-center")}>
      <h1 ref={headingRef} tabIndex={-1} className="max-w-heading-wide text-h1 focus:outline-none">
        {title}
      </h1>
      {intro ? <p className="max-w-lead text-lead text-fg-secondary">{intro}</p> : null}
    </header>
  );
}

/** One compact "Need help?" line at the foot of every registration screen (logo guidance is not needed while registering). */
export function RegistrationHelp() {
  return (
    <section aria-label="Help" className="h-full">
      <Panel padding="sm" className="flex h-full items-center gap-4">
        <IconBadge icon="headset" />
        <p className="min-w-0 text-body-sm text-fg-secondary">
          <span className="font-semibold text-fg">Need help?</span> Call us at{" "}
          <a href={contact.phoneHref} className="ds-numeric whitespace-nowrap font-semibold text-fg-link">
            {contact.phoneDisplay}
          </a>{" "}
          or email{" "}
          <a href={`mailto:${contact.email}`} className="font-semibold text-fg-link [overflow-wrap:anywhere]">
            {contact.email}
          </a>
          .
        </p>
      </Panel>
    </section>
  );
}
