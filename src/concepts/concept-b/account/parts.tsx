import type { ReactNode } from "react";
import { Panel, StateMessage, type IconName } from "@/design-system";

/** Heading block for an account section: title, one line of context, and the section's primary action. */
export function AccountHeading({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
      <div className="min-w-0">
        <h1 className="text-h2">{title}</h1>
        {description ? <p className="mt-2 max-w-[60ch] text-body text-fg-secondary">{description}</p> : null}
      </div>
      {action}
    </header>
  );
}

/** A titled panel inside an account section. */
export function AccountPanel({ title, description, children, id }: { title: string; description?: string; children: ReactNode; id?: string }) {
  return (
    <Panel as="section" aria-labelledby={id} className="grid gap-5 !p-card-sm sm:!p-card">
      <div className="border-b border-line pb-3">
        <h2 id={id} className="text-h5">
          {title}
        </h2>
        {description ? <p className="mt-1 text-body-sm text-fg-secondary">{description}</p> : null}
      </div>
      {children}
    </Panel>
  );
}

/** Compact empty state for a module with no records yet. */
export function AccountEmpty({ icon, title, body, action }: { icon: IconName; title: string; body?: string; action?: ReactNode }) {
  return <StateMessage icon={icon} title={title} body={body} action={action} className="!py-10" />;
}

/** Footnote for the prototype: details live in this browser tab only. */
export function PrototypeNote() {
  return <p className="mt-6 text-caption text-fg-secondary">Prototype: what you enter here is kept in this browser tab only and is not sent to a server.</p>;
}
