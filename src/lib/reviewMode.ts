/**
 * Client-review switches. While the site is being shared for review, only the pages that have been built open.
 * Set REVIEW_MODE to false to restore every link and the mega menus once the remaining pages exist.
 */
export const REVIEW_MODE = true;

/** Mega-menu panels in the header. Off during review. */
export const MEGA_MENUS_ENABLED = !REVIEW_MODE;

/**
 * Pages that links may open in review mode (path after the site's base path, no trailing slash): the homepage and the
 * horse rosette journey (listing, product pages, cart), and sign-in and registration so the registration flows can be
 * walked through end to end. The header still doesn't link to sign-in during review.
 */
export const BUILT_PATHS = new Set<string>(["", "/horse-rosettes", "/colour-chart", "/about-us", "/contact-us", "/cart", "/checkout", "/checkout/confirmation", "/account", "/account/login", "/account/register"]);

/** Path prefixes whose pages are all built: the stock horse rosette product pages and the registration flows. */
export const BUILT_PREFIXES = ["/horse-rosettes/", "/account/"];

export function isBuiltPath(pathname: string, basePath = ""): boolean {
  let p = pathname;
  if (basePath && p.startsWith(basePath)) p = p.slice(basePath.length);
  p = p.replace(/\/+$/, "");
  return BUILT_PATHS.has(p) || BUILT_PREFIXES.some((x) => p.startsWith(x));
}
