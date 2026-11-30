"use client";

import { useEffect, useState } from "react";
import { CART_EVENT, addedCount } from "@/lib/cart/prototypeStore";

/** Cart count in the header: the items added from listing pages in this browser tab (prototype), updated live. */
export function CartBadge({ base = 0 }: { base?: number }) {
  const [n, setN] = useState(base);
  useEffect(() => {
    const sync = () => setN(base + addedCount());
    sync();
    window.addEventListener(CART_EVENT, sync);
    return () => window.removeEventListener(CART_EVENT, sync);
  }, [base]);
  return (
    <>
      <span
        aria-hidden="true"
        className="ds-numeric absolute -right-2.5 -top-2 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-action-accent px-1 text-xs font-bold leading-none text-fg-on-accent ring-2 ring-surface"
      >
        {n > 99 ? "99+" : n}
      </span>
      <span className="sr-only">
        {n} {n === 1 ? "item" : "items"} in cart
      </span>
    </>
  );
}
