"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Button, Dialog, Icon, Select, Skeleton, StateMessage, useToast } from "@/design-system";
import { listingRepository, type Catalogue } from "@/lib/listing/repository";
import { PAGE_SIZE, applyFilters, facetsOf, hasActiveFilters, parseQuery, sortProducts, sortOptions, toParams } from "@/lib/listing/query";
import type { ListingQuery } from "@/lib/listing/types";
import { FilterFields } from "./FilterFields";
import { ListingCard } from "./ListingCard";

/**
 * Horse rosettes listing: country collections, filters, sort, grid and "Load more" on ONE data source.
 * "Load more" appends the next PAGE_SIZE products; the URL keeps the count (?page=n), so Back from a product page and a
 * shared link return to the same list length.
 * The URL query holds every choice (country, category, size, price, sort, page), so the sidebar, the mobile drawer, the
 * country buttons and the filter chips cannot disagree, and a result page can be shared.
 * PROTOTYPE rule: choosing a country FILTERS this list. The final behaviour is unconfirmed (see ListingRepository).
 */
export function HorseListing() {
  const router = useRouter();
  const toast = useToast();
  const pathname = usePathname();
  const search = useSearchParams();
  const q = useMemo(() => parseQuery(new URLSearchParams(search.toString())), [search]);

  const [data, setData] = useState<Catalogue | null>(null);
  const [failed, setFailed] = useState(false);
  const load = useCallback(() => {
    setFailed(false);
    setData(null);
    listingRepository.getHorseRosettes().then(setData, () => setFailed(true));
  }, []);
  useEffect(load, [load]);

  /* The newest query. Changes build on it (not on the last rendered query), so quick successive clicks all survive
     even before the address has caught up. Address changes from elsewhere (back button) re-sync it after a moment. */
  const latest = useRef(q);
  const sent = useRef({ qs: "", at: 0 });
  useEffect(() => {
    const qs = toParams(q).toString();
    if (qs === sent.current.qs || Date.now() - sent.current.at > 1500) latest.current = q;
  }, [q]);

  const update = useCallback(
    (patch: Partial<ListingQuery> | ((cur: ListingQuery) => Partial<ListingQuery>)) => {
      const p = typeof patch === "function" ? patch(latest.current) : patch;
      const next = { ...latest.current, ...p, page: p.page ?? 1 };
      latest.current = next;
      const qs = toParams(next).toString();
      sent.current = { qs, at: Date.now() };
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [router, pathname],
  );

  const facets = useMemo(() => (data ? facetsOf(data.products) : null), [data]);
  const filtered = useMemo(() => (data ? sortProducts(applyFilters(data.products, q), q.sort) : []), [data, q]);
  const shown = Math.min(filtered.length, Math.max(1, q.page) * PAGE_SIZE);
  const view = useMemo(() => filtered.slice(0, shown), [filtered, shown]);
  /* After "Load more", keyboard focus moves to the first new card so the user continues where the list grew. */
  const focusFrom = useRef<number | null>(null);
  const listRef = useRef<HTMLUListElement>(null);
  useEffect(() => {
    if (focusFrom.current === null) return;
    const card = listRef.current?.children[focusFrom.current]?.querySelector<HTMLAnchorElement>("h3 a");
    if (card) {
      card.focus({ preventScroll: true });
      focusFrom.current = null;
    }
  }, [shown]);

  if (failed)
    return <StateMessage tone="error" title="We couldn't load the products" body="Check your connection and try again." action={<Button variant="primary" onClick={load}>Try again</Button>} />;
  if (!data || !facets)
    return (
      <div role="status" aria-label="Loading products" className="grid gap-6 lg:grid-cols-[16rem_minmax(0,1fr)]">
        <Skeleton className="hidden h-96 lg:block" />
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }, (_, i) => (
            <Skeleton key={i} className="aspect-[3/4] rounded-md" />
          ))}
        </div>
      </div>
    );

  const countryName = (id: string) => data.countries.find((c) => c.id === id)?.name ?? id;
  const catLabel = (id: string) => data.categories.find((c) => c.id === id)?.label ?? id;
  const chips: { key: string; label: string; remove: () => void }[] = [
    ...(q.country ? [{ key: "country", label: countryName(q.country), remove: () => update({ country: undefined }) }] : []),
    ...q.categories.map((c) => ({ key: `cat-${c}`, label: catLabel(c), remove: () => update({ categories: q.categories.filter((x) => x !== c) }) })),
    ...(q.diameterMin !== undefined || q.diameterMax !== undefined
      ? [{ key: "dia", label: `Ø ${q.diameterMin ?? facets.diameter.min}–${q.diameterMax ?? facets.diameter.max} cm`, remove: () => update({ diameterMin: undefined, diameterMax: undefined }) }]
      : []),
    ...(q.lengthMin !== undefined || q.lengthMax !== undefined
      ? [{ key: "len", label: `Length ${q.lengthMin ?? facets.length.min}–${q.lengthMax ?? facets.length.max} cm`, remove: () => update({ lengthMin: undefined, lengthMax: undefined }) }]
      : []),
    ...(q.priceMin !== undefined || q.priceMax !== undefined
      ? [{ key: "price", label: `SEK ${q.priceMin ?? facets.price.min}–${q.priceMax ?? facets.price.max}`, remove: () => update({ priceMin: undefined, priceMax: undefined }) }]
      : []),
  ];
  const clearAll = () => update({ country: undefined, categories: [], diameterMin: undefined, diameterMax: undefined, lengthMin: undefined, lengthMax: undefined, priceMin: undefined, priceMax: undefined });
  const countOnly = hasActiveFilters(q) ? chips.length : 0;
  const fields = (prefix: string) => <FilterFields q={q} facets={facets} categories={data.categories} countries={data.countries} onChange={update} idPrefix={prefix} />;

  return (
    <div className="grid gap-8 lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-10">
      {toast.node}
      <aside aria-label="Filters" className="hidden lg:block">
        <div className="flex items-center justify-between pb-4">
          <h2 className="text-h5">Filters</h2>
          {hasActiveFilters(q) ? (
            <Button variant="text" size="sm" onClick={clearAll}>
              Clear all
            </Button>
          ) : null}
        </div>
        {fields("side")}
      </aside>

      <section aria-label="Products" className="min-w-0">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <p role="status" aria-live="polite" className="ds-numeric text-body-sm text-fg-secondary">
            {filtered.length} {filtered.length === 1 ? "product" : "products"}
          </p>
          <div className="flex w-full flex-wrap items-end gap-3 sm:w-auto">
            <div className="lg:hidden">
              <Dialog
                variant="drawer"
                title="Filters"
                trigger={(open) => (
                  <Button variant="outline" size="md" iconStart="filter" onClick={open}>
                    Filters{countOnly ? ` (${countOnly})` : ""}
                  </Button>
                )}
                footer={(close) => (
                  <>
                    {hasActiveFilters(q) ? (
                      <Button variant="outline" onClick={clearAll}>
                        Clear all
                      </Button>
                    ) : null}
                    <Button variant="primary" onClick={close}>
                      Show {filtered.length} {filtered.length === 1 ? "product" : "products"}
                    </Button>
                  </>
                )}
              >
                {fields("drawer")}
              </Dialog>
            </div>
            <div className="grid min-w-[13rem] flex-1 gap-1 sm:flex-none">
              <label htmlFor="listing-sort" className="sr-only">
                Sort by
              </label>
              <Select id="listing-sort" value={q.sort} onChange={(e) => update({ sort: e.target.value as ListingQuery["sort"] })} className="w-full sm:min-w-[12rem]">
                {sortOptions.map((s) => (
                  <option key={s.id} value={s.id}>
                    Sort: {s.label}
                  </option>
                ))}
              </Select>
            </div>
          </div>
        </div>

        {chips.length > 0 ? (
          <ul aria-label="Applied filters" className="mt-4 flex flex-wrap items-center gap-2">
            {chips.map((c) => (
              <li key={c.key}>
                <button
                  type="button"
                  onClick={c.remove}
                  aria-label={`Remove filter: ${c.label}`}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-selected-surface px-3 text-body-sm font-semibold text-fg transition-colors duration-fast hover:bg-action-secondary-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                >
                  {c.label}
                  <Icon name="close" size={16} />
                </button>
              </li>
            ))}
            <li>
              <Button variant="text" size="sm" onClick={clearAll}>
                Clear all
              </Button>
            </li>
          </ul>
        ) : null}

        {filtered.length === 0 ? (
          <StateMessage
            className="mt-6"
            icon="search"
            title={q.country && chips.length === 1 ? `No products in the ${countryName(q.country)} collection yet` : "No products match these filters"}
            body="Try removing a filter or choosing another collection."
            action={
              <Button variant="primary" onClick={clearAll}>
                Clear filters
              </Button>
            }
          />
        ) : (
          <>
            <ul ref={listRef} className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-4">
              {view.map((p) => (
                <li key={p.id}>
                  <ListingCard product={p} onAdded={(prod, d) => toast.show({ title: "Added to cart", body: `${prod.name}, ${d.name}. Prototype cart: kept in this browser tab only.` })} />
                </li>
              ))}
            </ul>
            {filtered.length > PAGE_SIZE ? (
              <div className="mx-auto mt-10 grid max-w-xs justify-items-center gap-3 text-center">
                <p className="ds-numeric text-body-sm text-fg-secondary">
                  Showing {shown} of {filtered.length} products
                </p>
                <div className="h-1 w-full overflow-hidden rounded-full bg-line" aria-hidden="true">
                  <div className="h-full rounded-full bg-fg transition-[width] duration-base ease-standard" style={{ width: `${(shown / filtered.length) * 100}%` }} />
                </div>
                {shown < filtered.length ? (
                  <Button
                    variant="outline"
                    size="md"
                    className="mt-2 min-w-[12rem]"
                    onClick={() => {
                      focusFrom.current = shown;
                      update({ page: Math.ceil(shown / PAGE_SIZE) + 1 });
                    }}
                  >
                    Load more
                  </Button>
                ) : null}
              </div>
            ) : null}
          </>
        )}
      </section>
    </div>
  );
}
