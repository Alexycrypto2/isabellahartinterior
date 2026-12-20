export const AMAZON_TAG = "isabelleharti-20";

export const amazonSearchUrl = (query: string) =>
  `https://www.amazon.com/s?k=${encodeURIComponent(query)}&tag=${AMAZON_TAG}`;

/** Public-display gate: a product may only be shown to readers when it has a
 *  real photo and a specific, correctly-tagged Amazon product link.
 *  Bare homepages, /s?k= search links, wrong-tag links and image-less rows
 *  stay in admin (useAllProducts) until fixed — they never render publicly. */
export function isDisplayableProduct(p: {
  affiliate_url?: string | null;
  image_url?: string | null;
}): boolean {
  if (!p.image_url || p.image_url.includes("placeholder")) return false;
  if (!p.affiliate_url) return false;
  try {
    const u = new URL(p.affiliate_url);
    if (!/(^|\.)amazon\.[a-z.]+$/.test(u.hostname)) return false;
    if (u.searchParams.get("tag") !== AMAZON_TAG) return false;
    return /\/(dp|gp\/product|gp\/aw\/d)\/[A-Z0-9]{10}/i.test(u.pathname);
  } catch {
    return false;
  }
}
