import { headerNav } from "@/concepts/concept-b/headerNav";
import { primaryNav } from "@/content/site";
import { horseProducts } from "@/lib/listing/mock";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

/**
 * Build-time list of the stub pages the prototype links to (categories, designer, cart, legal pages...).
 * Scans the source for "/concept-a/..." paths and "${BASE}/..." template links, so the static export gets a page for
 * every link the homepage shows. Only used by generateStaticParams.
 */
function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (/\.(tsx?|css)$/.test(name)) out.push(p);
  }
  return out;
}

export function stubSlugs(): { slug: string[] }[] {
  const found = new Set<string>();
  const re = /(?<!concepts)(?:\/concept-[ab]|\$\{BASE\}|\$\{base\})\/([a-z0-9][a-z0-9-]*(?:\/[a-z0-9][a-z0-9-]*)*)/g;
  for (const file of walk(join(process.cwd(), "src"))) {
    const text = readFileSync(file, "utf8");
    for (const m of text.matchAll(re)) found.add(m[1]!);
    /* Literal site-root links in content and mock data, e.g. href: "/faq". */
    if (/[\\/](content|lib)[\\/]/.test(file)) for (const m of text.matchAll(/href: ["`]\/([a-z0-9][a-z0-9-]*(?:\/[a-z0-9][a-z0-9-]*)*)["`]/g)) found.add(m[1]!);
  }
  /* Header menu links built by a helper (Norwegian, Finnish, Accessories), which the scan above cannot see. */
  for (const g of headerNav(primaryNav, "")) for (const c of g.columns) for (const l of c.links) if (/^\/(?!concept-)[a-z0-9]/.test(l.href)) found.add(l.href.slice(1));
  /* Linked from the auth forms through AUTH_ROUTES. */
  found.add("account/forgot-password");
  /* Routes with their own page. */
  found.add("checkout");
  found.add("wishlist");
  /* Stock horse rosette pages have their own route (horse-rosettes/[slug]); never generate a stub over them. */
  for (const p of horseProducts) if (p.kind === "stock") found.delete(`horse-rosettes/${p.slug}`);
  for (const own of ["account/login", "account/register", "account/register/company", "account/register/association", "account/register/personal", "account/choose", "about-us", "contact-us", "colour-chart", "checkout", "checkout/confirmation", "account", "account/information", "account/addresses", "account/orders", "account/wishlist", "account/reviews", "account/designs", "account/subscription", "account/logos", "account/saved-designs", "account/order-history", "account/manage-subaccounts", "account/find-subaccounts", "cart", "quickorder", "horse-rosettes", "concept-a", "concept-b", "design-system"]) found.delete(own);
  return [...found].map((s) => ({ slug: s.split("/") }));
}
