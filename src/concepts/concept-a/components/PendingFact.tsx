import type { ReactNode } from "react";
import type { Unconfirmed } from "@/lib/content/types";

interface PendingFactProps<T> {
  fact: Unconfirmed<T>;
  render?: (value: T) => ReactNode;
  tone?: "light" | "dark";
}

/** The visible "To confirm" tag was removed at the client's request; the value reads as plain text. */
export function PendingFact<T>({ fact, render }: PendingFactProps<T>) {
  return <>{render ? render(fact.value) : String(fact.value)}</>;
}
