// Runs before dev/build: copies the live dynamic sitemap (backend function) into public/sitemap.xml
// so the standard /sitemap.xml address works on any host. Keeps the existing file if fetch fails.
import { writeFileSync, existsSync, readFileSync } from "fs";
import { resolve } from "path";

const env = existsSync(".env") ? readFileSync(".env", "utf8") : "";
const projectId =
  process.env.VITE_SUPABASE_PROJECT_ID ||
  env.match(/VITE_SUPABASE_PROJECT_ID="?([^"\n]+)"?/)?.[1] ||
  // Public project ref, same fallback already used by prerender/edge function
  "hgjqfmechyneaqhipilt";

const slugify = (s: string) =>
  s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

// Force canonical www host and clean blog/shop slugs in the fetched XML
const cleanSitemap = (xml: string) =>
  xml
    .replaceAll("https://isabellehartinteriors.com", "https://www.isabellehartinteriors.com")
    .replace(/\/(blog|shop)\/([^<]+)/g, (_m, kind, slug) => `/${kind}/${slugify(decodeURIComponent(slug))}`);

async function main() {
  if (!projectId) return console.warn("sitemap: no project id, skipped");
  try {
    const res = await fetch(`https://${projectId}.supabase.co/functions/v1/sitemap`);
    const xml = await res.text();
    if (!res.ok || !xml.includes("<urlset")) throw new Error(`status ${res.status}`);
    let out = cleanSitemap(xml);
    // AdSense/thin-content guard: only specific, correctly-tagged Amazon
    // product pages belong in the sitemap (same gate as the public shop,
    // src/lib/affiliate.ts). Search/short links and placeholder rows stay out.
    try {
      const key = process.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
        "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhnanFmbWVjaHluZWFxaGlwaWx0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjcwMTIzNzgsImV4cCI6MjA4MjU4ODM3OH0.GTaIF41veNzl3X29cC9VjEj7uaNK0Ej9s02vZ59HWxE";
      const pr = await fetch(`https://${projectId}.supabase.co/rest/v1/products?select=slug,description,affiliate_url,image_url&is_active=eq.true`, {
        headers: { apikey: key, Authorization: `Bearer ${key}` },
      });
      const products: any[] = pr.ok ? await pr.json() : [];
      const keep = new Set(products.filter((x) => {
        if (!x.image_url || x.image_url.includes("placeholder")) return false;
        if (/paste your|sitestripe|placeholder|lorem ipsum|affiliate url\s*:/i.test(x.description || "")) return false;
        try {
          const u = new URL(x.affiliate_url);
          return /(^|\.)amazon\.[a-z.]+$/.test(u.hostname) &&
            u.searchParams.get("tag") === "isabelleharti-20" &&
            /\/(dp|gp\/product|gp\/aw\/d)\/[A-Z0-9]{10}/i.test(u.pathname);
        } catch { return false; }
      }).map((x) => slugify(x.slug)));
      if (keep.size) {
        out = out.replace(/\s*<url>\s*<loc>https:\/\/www\.isabellehartinteriors\.com\/shop\/([^<]+)<\/loc>[\s\S]*?<\/url>/g,
          (m, slug) => (keep.has(slug) ? m : ""));
      }
    } catch (e) { console.warn("sitemap: shop filter skipped", e); }
    // Room and style hub pages are indexable but missing from the edge
    // sitemap; append any that are absent (blogs already carry lastmod).
    const hubs = [
      ...["living-room","bedroom","kitchen","bathroom","dining","home-office","entryway","small-spaces","outdoor"].map((x) => `/rooms/${x}`),
      ...["modern","minimalist","japandi","scandinavian","organic-modern","contemporary","traditional","quiet-luxury","warm-minimalism"].map((x) => `/style-guides/${x}`),
    ];
    for (const hub of hubs) {
      if (!out.includes(`${hub}</loc>`)) {
        out = out.replace("</urlset>",
          `  <url>\n    <loc>https://www.isabellehartinteriors.com${hub}</loc>\n    <changefreq>weekly</changefreq>\n    <priority>0.6</priority>\n  </url>\n</urlset>`);
      }
    }
    if (!out.includes("/terms</loc>")) {
      out = out.replace("</urlset>",
        `  <url>\n    <loc>https://www.isabellehartinteriors.com/terms</loc>\n    <changefreq>yearly</changefreq>\n    <priority>0.3</priority>\n  </url>\n</urlset>`);
    }
    writeFileSync(resolve("public/sitemap.xml"), out);
    console.log("sitemap.xml written");
  } catch (e) {
    console.warn("sitemap: fetch failed, keeping existing file", e);
  }
}
main();
