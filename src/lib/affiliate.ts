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

/** Strip internal admin/placeholder lines that must never render publicly
 *  (e.g. "Affiliate URL: (paste your SiteStripe ... link here)", Price:/Badge:
 *  import notes). Keeps the real reader-facing description. */
export function cleanProductDescription(text?: string | null): string {
  if (!text) return "";
  return text
    .split(/\r?\n/)
    .filter((line) => !/^\s*(affiliate url|primary category|room categories|badge|original price|price|rating|number of reviews)\s*:/i.test(line))
    .filter((line) => !/paste your|sitestripe|placeholder|lorem ipsum/i.test(line))
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export const hasPlaceholderText = (text?: string | null): boolean =>
  !!text && /paste your|sitestripe|placeholder|lorem ipsum|affiliate url\s*:/i.test(text);
