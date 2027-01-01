// Shared SEO helpers for the React blog page and the build-time prerender,
// so crawlers and readers always see the same title, dates and trust copy.
export const SITE = "https://www.isabellehartinteriors.com";
export const AUTHOR_NAME = "Isabelle Hart";
export const AUTHOR_URL = `${SITE}/about`;

// Older posts were saved with three author spellings ("Isabella Hart",
// "Isabelle Hart Interiors"); the byline and schema always use the brand name.
export const canonicalAuthor = (_author?: string | null) => AUTHOR_NAME;

// dateModified must never predate publication (PlantedAndSimple rule).
export const latestDate = (created?: string | null, updated?: string | null) => {
  const c = created ? Date.parse(created) : NaN;
  const u = updated ? Date.parse(updated) : NaN;
  if (Number.isNaN(c)) return updated || created || "";
  if (Number.isNaN(u) || u < c) return created || "";
  return updated || created || "";
};

// Show "Updated" only when the update landed on a later calendar day.
export const showUpdated = (created?: string | null, updated?: string | null) =>
  Boolean(created && updated && updated.slice(0, 10) > created.slice(0, 10));

// One-off meta repairs found in the Jan 1 audit: a missing meta title, a
// truncated one ("...Calm and Colle"), a trailing "|" and a 161-char
// description. Everything else already sits inside the limits.
const META_TITLE_OVERRIDES: Record<string, string> = {
  "valentine-bedroom-ideas": "15 Valentine Bedroom Ideas for Romance",
  "organic-modern-living-room-ideas": "17 Organic Modern Living Room Ideas",
  "winter-decor-after-christmas-cozy-ideas": "15 January Reset Ideas After Christmas",
};
const META_DESC_OVERRIDES: Record<string, string> = {
  "diy-home-decor-fall":
    "9 DIY fall home decor ideas with real measurements — foraged branches, velvet pumpkins, aged-look vases and a 30-minute entryway, most of them free.",
  "powder-room-ideas":
    "15 powder room ideas with vanity, panelling, mirror and lighting measurements that turn a small half-bath into a jewel-box room guests remember.",
};

const stripBrand = (t: string) =>
  t.replace(/\s*\|\s*(Isabelle Hart( Interiors)?)?\s*$/i, "").replace(/\s*\|\s*$/, "").trim();

// Title tag: brand suffix only when the whole tag stays within 60 chars.
export const metaTitle = (slug: string, meta?: string | null, title?: string | null) => {
  const base = stripBrand(META_TITLE_OVERRIDES[slug] || meta || title || "");
  const branded = `${base} | Isabelle Hart Interiors`;
  return branded.length <= 60 ? branded : base;
};

export const metaDescription = (slug: string, meta?: string | null, excerpt?: string | null) =>
  (META_DESC_OVERRIDES[slug] || meta || excerpt || "").replace(/most of them f$/, "most of them free.");

// Bespoke quick answers for the 6 posts published without one, written from
// each post's own content. New posts must ship their own Quick answer.
const QUICK_ANSWERS: Record<string, string> = {
  "home-office-paint-colors":
    "Start with a soft blue-green or warm greige if the room is small or north-facing, and save deep navy for a room with strong daylight. The 8 shades below each carry their exact code and LRV, so you can sample the real colour in your own light before committing.",
  "entryway-console-table-decor":
    "Copy the proportions, not just the pieces: a slim console about 48 inches wide, a mirror hung 6 to 8 inches above it, one lamp for warm light, and closed storage underneath so keys and post have somewhere to go. The 7 pieces below give the exact sizes that make the look work.",
  "how-to-make-small-bedroom-look-bigger":
    "Put the bed on the longest wall, hang curtains high and wide, buy the rug one size bigger than you planned, and layer light instead of relying on one ceiling bulb. These 9 measured rules make a small bedroom feel bigger without removing anything you need.",
  "guest-bedroom-ideas":
    "A guest bedroom works when someone can sleep well, charge a phone, put a bag down and close the door. The 15 finished rooms below cover hotel white, sage, navy, twin beds and a small-room daybed, each with paint shades and measurements you can copy.",
  "laundry-room-ideas":
    "Most laundry rooms fail on layout first: no folding counter, nowhere for wet clothes, detergent balanced on the dryer. The 15 rooms below each solve that differently, from a stacked hallway closet to a mudroom combo, with the counter heights and storage that make wash day calmer.",
  "cozy-living-room-ideas":
    "A cold living room usually has a floating rug, short curtains and one cool ceiling light. The 17 rooms below fix warmth with real measurements for rugs, lighting, curtains and cushions, so the room feels layered and expensive rather than plain.",
};

export const quickAnswerFor = (slug: string) => QUICK_ANSWERS[slug] || "";

// Methodology box shown on every guide (PlantedAndSimple "How we chose
// these"). Wording mirrors the About page standard; nothing here claims
// testing, prices or results we do not have.
export const methodologyHtml = (room?: string | null, category?: string | null) => {
  const focus = room ? room.replace(/-/g, " ") : (category || "home").toLowerCase();
  return (
    `<h2>How we chose these ideas</h2>` +
    `<p>Every idea in this ${focus} guide was chosen because it solves a real room problem, ` +
    `not because it photographs well. We check each one for the measurements that make it work ` +
    `in an actual home — rug and curtain sizes, hanging heights, walking space and light — and ` +
    `for a palette that repeats with intention instead of clashing.</p>` +
    `<p>Counts in the title match the ideas on the page, images are matched to the section they ` +
    `sit in, and room photos are editorial inspiration for the palette and layout, not pictures ` +
    `of the exact products linked. Isabelle Hart Interiors is AI-assisted and edited to our ` +
    `standard before publishing; we do not invent prices, reviews or results. ` +
    `Read more about <a href="/about#how-we-choose-and-check">how we choose and check our guides</a>.</p>`
  );
};

export const breadcrumbItems = (slug: string, title: string, room?: string | null) => {
  const items = [
    { name: "Home", url: `${SITE}/` },
    { name: "Blog", url: `${SITE}/blog` },
  ];
  if (room) {
    items.push({
      name: room.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
      url: `${SITE}/rooms/${room}`,
    });
  }
  items.push({ name: title, url: `${SITE}/blog/${slug}` });
  return items;
};

export const breadcrumbJsonLd = (slug: string, title: string, room?: string | null) => ({
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: breadcrumbItems(slug, title, room).map((item, i) => ({
    "@type": "ListItem",
    position: i + 1,
    name: item.name,
    item: item.url,
  })),
});
