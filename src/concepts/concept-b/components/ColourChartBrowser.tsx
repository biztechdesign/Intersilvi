"use client";

import Image from "next/image";
import { useId, useRef, useState, type KeyboardEvent } from "react";
import { Icon, cx } from "@/design-system";
import { motionClass } from "@/design-system/motion-classes";
import type { ChartSection } from "@/content/colourChart";

/**
 * The colour chart: a category list beside the swatch grid, with a search box that filters every category.
 * Built to grow: categories and their short labels come from the data (CMS), so any number of categories and longer
 * translated names fit. From 1024px the categories are a vertical list where long names wrap; below that they are chips
 * that wrap onto as many rows as needed. Nothing scrolls sideways out of sight.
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
    const map: Record<string, number> = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: sections.length - 1 };
    if (!(e.key in map)) return;
    e.preventDefault();
    const next = sections[(map[e.key]! + sections.length) % sections.length];
    if (next) {
      setActive(next.id);
      refs.current[next.id]?.focus();
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-10 xl:gap-12">
      <div className="grid content-start gap-4 lg:gap-5">
        <label className="relative block">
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
        <div>
          <p id={`${base}-cats`} className="mb-2 hidden text-label text-fg-secondary lg:block">
            Categories
          </p>
          <div role="tablist" aria-labelledby={`${base}-cats`} aria-orientation="vertical" className="flex flex-wrap gap-2 lg:flex-col lg:gap-1">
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
                    "flex min-h-10 items-center justify-between gap-3 rounded-pill border px-4 py-1.5 text-left text-body-sm transition-colors duration-fast focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus",
                    "lg:min-h-11 lg:rounded-md lg:border-0 lg:border-l-2 lg:py-2.5 lg:pl-4 lg:pr-3",
                    selected
                      ? "border-selected bg-selected-surface font-semibold text-fg lg:border-selected"
                      : "border-line bg-surface text-fg-secondary hover:border-line-strong hover:text-fg lg:border-transparent lg:bg-transparent lg:hover:bg-surface-alt",
                  )}
                >
                  <span className="min-w-0 [overflow-wrap:anywhere]">{s.label ?? s.title}</span>
                  <span className="ds-numeric flex-none font-normal text-fg-secondary">{s.items.length}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div role="tabpanel" id={`${base}-panel`} aria-labelledby={`${base}-tab-${current.id}`} className="min-w-0">
        <h2 className="text-h3">{current.title}</h2>
        {current.items.length ? (
          <ul className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 md:grid-cols-4 lg:grid-cols-4 xl:grid-cols-5">
            {current.items.map((c) => (
              <li key={c.src} className="min-w-0">
                <figure className="group overflow-hidden rounded-lg border border-line bg-surface">
                  <div className="relative aspect-[6/5]">
                    <Image
                      src={c.src}
                      alt={current.kind === "photo" ? `${c.name} ribbon` : `${c.name} pattern`}
                      fill
                      sizes="(min-width: 1280px) 190px, (min-width: 1024px) 180px, (min-width: 768px) 25vw, (min-width: 640px) 33vw, 50vw"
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
            {totalMatches ? `No match for “${query.trim()}” in this category. Other categories have ${totalMatches} ${totalMatches === 1 ? "match" : "matches"}.` : `No colour matches “${query.trim()}”.`}
          </p>
        )}
      </div>
    </div>
  );
}
