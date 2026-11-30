import type { Metadata } from "next";
import { WishlistView } from "@/concepts/concept-b/account/RecordViews";

export const metadata: Metadata = { title: "My wishlist", robots: { index: false, follow: false } };

export default function Page() {
  return <WishlistView />;
}
