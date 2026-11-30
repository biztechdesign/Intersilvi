import { Icon, type IconName } from "@/design-system";
import { contact } from "@/content/site";
import { footerCopy } from "@/content/concept-b";

function Row({ icon, label, children }: { icon: IconName; label: string; children: React.ReactNode }) {
  return (
    <li className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3">
      <Icon name={icon} size={20} className="mt-0.5 text-fg-link" />
      <div>
        <p className="text-label text-fg-muted">{label}</p>
        <div className="mt-0.5 text-body text-fg">{children}</div>
      </div>
    </li>
  );
}

/**
 * Direct contact details, from the site's own configuration (content/site.ts, footerCopy). Email and phone are real
 * links. Opening hours are the ones the live site publishes.
 */
export function ContactInformation() {
  const h = footerCopy.help;
  return (
    <aside aria-labelledby="contact-info-title" className="rounded-lg bg-surface-alt p-5 sm:p-6">
      <h2 id="contact-info-title" className="text-h4">
        Contact Inter Silvi
      </h2>
      <ul className="mt-5 grid gap-5">
        <Row icon="mail" label="Email">
          <a href={`mailto:${contact.email}`} className="font-semibold text-fg-link [overflow-wrap:anywhere]">
            {contact.email}
          </a>
        </Row>
        <Row icon="phone" label="Phone">
          <a href={contact.phoneHref} className="ds-numeric font-semibold text-fg-link">
            {contact.phoneDisplay}
          </a>
        </Row>
        <Row icon="pin" label="Address">
          <address className="not-italic">
            {contact.company}
            <br />
            {contact.street}
            <br />
            {contact.postcode} {contact.town}, {contact.country}
          </address>
        </Row>
        <Row icon="clock" label={h.hoursTitle}>
          <dl className="ds-numeric grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-0.5 text-body-sm">
            {h.hours.map((r) => (
              <div key={r.days} className="contents">
                <dt className="text-fg-secondary">{r.days}</dt>
                <dd>{r.time}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-1.5 text-body-sm text-fg-muted">{h.holidayNote}</p>
        </Row>
      </ul>
    </aside>
  );
}
