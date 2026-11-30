"use client";

import { Checkbox, Icon, Radio } from "@/design-system";
import { RangeSlider } from "./RangeSlider";
import { Flag, type FlagId } from "../components/BrandMark";
import type { CountryCollection, CountryId, HorseCategory, HorseCategoryId, ListingFacets, ListingQuery } from "@/lib/listing/types";

export const flagOf = (id: CountryId): FlagId => (id === "en" ? "com" : id);

const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

function Group({ legend, children, open = true }: { legend: string; children: React.ReactNode; open?: boolean }) {
  return (
    <details open={open} className="group border-b border-line pb-5">
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 text-sm font-semibold text-fg [&::-webkit-details-marker]:hidden">
        {legend}
        <Icon name="chevron-down" size={18} className="flex-none text-fg-secondary transition-transform duration-fast group-open:rotate-180" />
      </summary>
      <div className="mt-1 grid gap-1 text-fg-secondary [&_label>span:first-child]:!text-sm [&_label>span:first-child]:!leading-snug [&_label]:text-fg [&_input:checked~label]:font-medium">{children}</div>
    </details>
  );
}

/**
 * The filter groups, shared by the desktop sidebar and the mobile drawer. They hold no state of their own: every value
 * comes from the URL query, so both places always agree and nothing is lost when the drawer opens or closes.
 */
export function FilterFields({
  q,
  facets,
  categories,
  countries,
  onChange,
  idPrefix,
}: {
  q: ListingQuery;
  facets: ListingFacets;
  categories: HorseCategory[];
  countries: CountryCollection[];
  onChange: (patch: Partial<ListingQuery> | ((cur: ListingQuery) => Partial<ListingQuery>)) => void;
  idPrefix: string;
}) {
  return (
    <div className="grid gap-5">
      <Group legend="Product category">
        <Checkbox className="py-1" id={`${idPrefix}-cat-all`} label="All horse rosettes" name={`${idPrefix}-cat`} checked={q.categories.length === 0} onChange={() => onChange({ categories: [] })} />
        {categories.map((c) => (
          <Checkbox className="py-1" key={c.id} id={`${idPrefix}-cat-${c.id}`} label={c.label} name={`${idPrefix}-cat`} checked={q.categories.includes(c.id as HorseCategoryId)} onChange={() => onChange((cur) => ({ categories: toggle(cur.categories, c.id as HorseCategoryId) }))} />
        ))}
      </Group>
      <Group legend="Country collection">
        <Radio className="py-1" id={`${idPrefix}-country-all`} label="All countries" name={`${idPrefix}-country`} checked={!q.country} onChange={() => onChange({ country: undefined })} />
        {countries.map((c) => (
          <Radio
            className="py-1"
            key={c.id}
            id={`${idPrefix}-country-${c.id}`}
            label={
              <span className="inline-flex items-center gap-2">
                <Flag id={flagOf(c.id)} />
                {c.name}
              </span>
            }
            name={`${idPrefix}-country`}
            checked={q.country === c.id}
            onChange={() => onChange({ country: c.id })}
          />
        ))}
      </Group>
      <Group legend="Diameter">
        <RangeSlider
          label="Diameter"
          min={facets.diameter.min}
          max={facets.diameter.max}
          low={q.diameterMin ?? facets.diameter.min}
          high={q.diameterMax ?? facets.diameter.max}
          format={(n) => `${n} cm`}
          onChange={(lo, hi) => onChange({ diameterMin: lo <= facets.diameter.min ? undefined : lo, diameterMax: hi >= facets.diameter.max ? undefined : hi })}
        />
      </Group>
      <Group legend="Length">
        <RangeSlider
          label="Length"
          min={facets.length.min}
          max={facets.length.max}
          low={q.lengthMin ?? facets.length.min}
          high={q.lengthMax ?? facets.length.max}
          format={(n) => `${n} cm`}
          onChange={(lo, hi) => onChange({ lengthMin: lo <= facets.length.min ? undefined : lo, lengthMax: hi >= facets.length.max ? undefined : hi })}
        />
      </Group>
      <Group legend="Price (SEK, excl. VAT)">
        <RangeSlider
          label="Price"
          min={facets.price.min}
          max={facets.price.max}
          step={2}
          low={q.priceMin ?? facets.price.min}
          high={q.priceMax ?? facets.price.max}
          format={(n) => `${n}`}
          onChange={(lo, hi) => onChange({ priceMin: lo <= facets.price.min ? undefined : lo, priceMax: hi >= facets.price.max ? undefined : hi })}
        />
      </Group>
    </div>
  );
}
