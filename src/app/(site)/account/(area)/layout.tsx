import type { ReactNode } from "react";
import { AccountShell } from "@/concepts/concept-b/account/AccountShell";

/** Shared frame for every My account page (not the sign-in and registration pages). */
export default function AccountAreaLayout({ children }: { children: ReactNode }) {
  return <AccountShell>{children}</AccountShell>;
}
