import type { ReactNode } from "react";
import type { Unconfirmed } from "@/lib/content/types";

interface PendingFactProps<T> {
  fact: Unconfirmed<T>;
  render?: (value: T) => ReactNode;
  tone?: "light" | "dark";
}

/**
 * Renders a value from PRODUCT.md's unconfirmed list. The visible "To confirm" tag was removed at the client's request,
 * so the value reads as plain text; `status` and `note` stay in the data so the tag can return when needed.
 */
export function PendingFact<T>({ fact, render }: PendingFactProps<T>) {
  return <>{render ? render(fact.value) : String(fact.value)}</>;
}
