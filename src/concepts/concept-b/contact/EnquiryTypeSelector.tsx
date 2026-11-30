"use client";

import { Icon, cx } from "@/design-system";
import { enquiryTypes, type EnquiryType } from "@/lib/contact/forms";

/**
 * The one enquiry selector: two equal cards on native radio inputs (arrow keys, Space and focus work without
 * script). The chosen card shows a border, a tinted surface AND a check mark, so selection never relies on colour alone.
 */
export function EnquiryTypeSelector({ value, onChange }: { value: EnquiryType; onChange: (t: EnquiryType) => void }) {
  return (
    <fieldset className="m-0 min-w-0 border-0 p-0">
      <legend className="mb-3 p-0 text-label text-fg">What can we help you with?</legend>
      <div className="grid gap-3 sm:grid-cols-2">
        {enquiryTypes.map((t) => {
          const on = value === t.id;
          return (
            <label
              key={t.id}
              className={cx(
                "relative flex cursor-pointer items-center gap-4 rounded-lg border p-4 transition-colors duration-fast",
                "has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-focus",
                on ? "border-selected bg-selected-surface shadow-[0_0_0_1px_rgb(var(--ds-color-selected))]" : "border-line bg-surface hover:border-line-strong hover:bg-surface-alt",
              )}
            >
              <input type="radio" name="enquiry-type" value={t.id} checked={on} onChange={() => onChange(t.id)} className="sr-only" />
              <span aria-hidden="true" className="grid h-11 w-11 flex-none place-items-center rounded-full bg-surface text-fg shadow-[inset_0_0_0_1px_rgb(var(--ds-color-line))]">
                <Icon name={t.icon} size={22} />
              </span>
              <span className="min-w-0 pr-7">
                <span className="block text-h6 text-fg">{t.title}</span>
                <span className="mt-0.5 block text-body-sm text-fg-secondary">{t.body}</span>
              </span>
              {on ? (
                <span aria-hidden="true" className="absolute right-4 top-1/2 -translate-y-1/2 grid h-6 w-6 place-items-center rounded-full bg-action-primary text-fg-inverse">
                  <Icon name="check" size={16} />
                </span>
              ) : null}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
