"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Button, cx } from "@/design-system";

/** The page already has its H1, so an H1 typed into the CMS becomes an H2. Root links get the site's base path. */
function prepare(html: string): string {
  const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
  return html.replace(/<(\/?)h1(?=[\s>])/gi, "<$1h2").replace(/href="\/(?!\/)/g, `href="${base}/`);
}

/**
 * Category description from the CMS (trusted HTML written by the store's own editors), shown below the product list.
 * The full text is always in the HTML; "Read more" only lifts the height limit. Short texts get no toggle.
 */
export function CategoryDescription({ html, label }: { html: string; label: string }) {
  const id = useId();
  const box = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [overflows, setOverflows] = useState(true);

  useEffect(() => {
    const el = box.current;
    if (!el || open) return;
    const measure = () => setOverflows(el.scrollHeight > el.clientHeight + 1);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [open]);

  return (
    <section aria-label={label} className="mt-14 border-t border-line pt-8 lg:pt-10">
      <div
        ref={box}
        id={id}
        /* Tabbing to a link in the hidden part opens the text, so focus is never out of sight. */
        onFocus={() => overflows && setOpen(true)}
        className={cx("ds-richtext max-w-reading", !open && "max-h-44 overflow-hidden", !open && overflows && "[mask-image:linear-gradient(to_bottom,#000_55%,transparent)]")}
        dangerouslySetInnerHTML={{ __html: prepare(html) }}
      />
      {overflows ? (
        <Button variant="outline" size="md" className="mt-4" iconEnd={open ? "chevron-up" : "chevron-down"} aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
          {open ? "Read less" : "Read more"}
        </Button>
      ) : null}
    </section>
  );
}
