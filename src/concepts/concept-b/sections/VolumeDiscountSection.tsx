import { volumeDiscount as v } from "@/content/concept-b";
import { cx } from "@/design-system";

/**
 * Volume discount: four tiers, larger orders and longer production time for a bigger discount. Follows the client's
 * reference layout (title and intro left, price note right, four equal cards) in the brand palette: navy figures on light grey
 * cards on the white page (the section follows "Our story" on white, so it adds no top padding), and the best-value tier on the navy inverse surface with a yellow label. One column on phones, two on tablets,
 * four from 1024px. Copy and figures come from `volumeDiscount` in src/content/concept-b.ts.
 */
export function VolumeDiscountSection() {
  return (
    <section id="volume-discount" aria-labelledby="volume-title" className="bg-surface pb-section">
      <div className="ds-container">
        <div data-stagger="" className="grid gap-3 text-center md:grid-cols-[minmax(0,1fr)_auto] md:items-end md:gap-8 md:text-left">
          <div>
            <h2 id="volume-title" className="mx-auto max-w-[20ch] text-h2 md:mx-0">
              {v.title}
            </h2>
            <p className="mx-auto mt-4 max-w-[60ch] text-lead text-fg-secondary md:mx-0">{v.body}</p>
          </div>
          <p className="text-body-sm text-fg-muted md:pb-1.5">{v.note}</p>
        </div>

        <ul data-stagger="" className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-5">
          {v.tiers.map((t) => (
            <li
              key={t.tier}
              className={cx(
                "flex flex-col rounded-lg border p-card",
                t.best ? "border-transparent bg-surface-inverse text-fg-inverse shadow-md" : "border-line bg-surface-alt text-fg",
              )}
            >
              <div className="flex min-h-7 items-center justify-between gap-3">
                <h3 className={cx("text-label", t.best ? "text-fg-inverse-muted" : "text-fg-secondary")}>Tier {t.tier}</h3>
                {t.best ? (
                  <span className="inline-flex items-center rounded-sm bg-brand-yellow px-2 py-0.5 text-caption font-bold uppercase tracking-wide text-brand-navy">
                    Best value
                  </span>
                ) : null}
              </div>
              <p className="mt-3 flex items-baseline gap-1.5">
                <span className={cx("ds-numeric text-h1", t.best ? "text-brand-yellow" : "text-brand-navy")}>{t.percent}%</span>
                <span className={cx("text-h6 font-bold", t.best ? "text-brand-yellow" : "text-brand-navy")}>off</span>
              </p>
              <dl className={cx("mt-5 grid gap-1.5 border-t pt-5 text-body", t.best ? "border-line-inverse text-fg-inverse-muted" : "border-line text-fg-secondary")}>
                <div>
                  <dt className="inline">Orders from </dt>
                  <dd className={cx("ds-numeric inline font-bold", t.best ? "text-fg-inverse" : "text-fg")}>{t.from}</dd>
                </div>
                <div>
                  <dt className="sr-only">Production time</dt>
                  <dd>
                    <span className={cx("ds-numeric font-bold", t.best ? "text-fg-inverse" : "text-fg")}>{t.days}</span> working days
                  </dd>
                </div>
              </dl>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
