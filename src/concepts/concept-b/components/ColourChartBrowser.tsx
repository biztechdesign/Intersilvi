"use client";

import Image from "next/image";
import { useId, useRef, useState, type KeyboardEvent } from "react";
import { Icon, cx } from "@/design-system";
import { motionClass } from "@/design-system/motion-classes";
import type { ChartSection } from "@/content/colourChart";

/** Short tab labels; the full section title heads the panel. */
const TAB_LABEL: Record<string, string> = {
  rosettes: "Award rosettes",
  sashes: "Horse & promotional sashes",
  patterns: "Patterns to print",
  metallic: "Metallic ribbon",
  tassels: "Tassels",
};

/**
 * The colour chart as tabs with counts and a search box on the same row. Searching filters the swatches by name in every
 * tab, and the counts show how many match, so a colour is easy to find without opening each tab.
 */
export function ColourChartBrowser({ sections }: { sections: ChartSection[] }) {
  const base = useId();
  const [active, setActive] = useState(sections[0]?.id ?? "");
  const [query, setQuery] = useState("");
  const refs = useRef<Record<string, HTMLButtonElement | null>>({});
  const q = query.trim().toLowerCase();

  const filtered = sections.map((s) => ({ ...s, items: q ? s.items.filter((i) => i.name.toLowerCase().includes(q)) : s.items }));
  const current = filtered.find((s) => s.id === active) ?? filtered[0]!;
  const totalMatches = filtered.reduce((n, s) => n + s.items.length, 0);

  function onKey(e: KeyboardEvent, i: number) {
    const map: Record<string, number> = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: sections.length - 1 };
    if (!(e.key in map)) return;
    e.preventDefault();
    const next = sections[(map[e.key]! + sections.length) % sections.length];
    if (next) {
      setActive(next.id);
      refs.current[next.id]?.focus();
    }
  }

  return (
    <div>
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between md:gap-6 md:border-b md:border-line">
        <div role="tablist" aria-label="Colour chart" className="-mb-px flex gap-6 overflow-x-auto shadow-[inset_0_-1px_0_rgb(var(--ds-color-line))] md:shadow-none [scrollbar-width:none] lg:gap-8">
          {filtered.map((s, i) => {
            const selected = s.id === current.id;
            return (
              <button
                key={s.id}
                ref={(el) => {
                  refs.current[s.id] = el;
                }}
                role="tab"
                id={`${base}-tab-${s.id}`}
                aria-controls={`${base}-panel`}
                aria-selected={selected}
                tabIndex={selected ? 0 : -1}
                onClick={() => setActive(s.id)}
                onKeyDown={(e) => onKey(e, i)}
                className={cx(
                  "relative min-h-12 flex-none whitespace-nowrap text-nav transition-colors duration-fast after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-selected after:transition-transform after:duration-base after:ease-emphasized motion-reduce:after:transition-none",
                  selected ? "font-bold text-fg after:scale-x-100" : "text-fg-secondary after:scale-x-0 hover:text-fg",
                )}
              >
                {TAB_LABEL[s.id] ?? s.title} <span className="font-normal text-fg-secondary">({s.items.length})</span>
              </button>
            );
          })}
        </div>
        <label className="relative order-first block md:order-none md:w-72 md:flex-none">
          <span className="sr-only">Search a colour</span>
          <Icon name="search" size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-fg-secondary" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search a colour…"
            autoComplete="off"
            className="h-11 w-full rounded-pill border border-line bg-surface-alt pl-11 pr-4 text-body-sm text-fg placeholder:text-fg-muted focus:border-line-input focus:bg-surface focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
          />
        </label>
      </div>

      <div role="tabpanel" id={`${base}-panel`} aria-labelledby={`${base}-tab-${current.id}`} className="pt-8">
        <h2 className="text-h3">{current.title}</h2>
        {current.items.length ? (
          <ul className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
            {current.items.map((c) => (
              <li key={c.src} className="min-w-0">
                <figure className="group overflow-hidden rounded-lg border border-line bg-surface">
                  <div className="relative aspect-[6/5]">
                    <Image
                      src={c.src}
                      alt={current.kind === "photo" ? `${c.name} ribbon` : `${c.name} pattern`}
                      fill
                      sizes="(min-width: 1280px) 190px, (min-width: 1024px) 230px, (min-width: 768px) 25vw, (min-width: 640px) 33vw, 50vw"
                      className={current.kind === "photo" ? `object-cover object-[50%_58%] ${motionClass.mediaZoom}` : "object-contain p-5"}
                      unoptimized={c.src.endsWith(".svg")}
                    />
                  </div>
                  <figcaption className="border-t border-line px-3 py-2 text-center text-body-sm font-semibold text-fg">{c.name}</figcaption>
                </figure>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-6 text-body text-fg-secondary">
            {totalMatches ? `No match for “${query.trim()}” in this tab. Other tabs have ${totalMatches} ${totalMatches === 1 ? "match" : "matches"}.` : `No colour matches “${query.trim()}”.`}
          </p>
        )}
      </div>
    </div>
  );
}
