import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SITE_URL = "https://www.isabellehartinteriors.com";

// Clean URL slug: lowercase, spaces/punctuation -> single hyphens
const slugify = (s: string) =>
  String(s ?? "").toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!
    );

    // Fetch published blog posts
    const { data: posts } = await supabase
      .from("blog_posts")
      .select("slug, updated_at")
      .eq("published", true)
      .order("updated_at", { ascending: false });

    // Fetch active products
    const { data: products } = await supabase
      .from("products")
      .select("slug, updated_at, description, affiliate_url, image_url")
      .eq("is_active", true)
      .order("updated_at", { ascending: false });

    const staticPages = [
      { loc: "/", changefreq: "weekly", priority: "1.0" },
      { loc: "/shop", changefreq: "daily", priority: "0.9" },
      { loc: "/blog", changefreq: "daily", priority: "0.9" },
      { loc: "/decor-ideas", changefreq: "daily", priority: "0.9" },
      { loc: "/rooms", changefreq: "weekly", priority: "0.8" },
      { loc: "/style-guides", changefreq: "weekly", priority: "0.8" },
      { loc: "/shop-my-finds", changefreq: "weekly", priority: "0.8" },
      { loc: "/inspiration", changefreq: "weekly", priority: "0.8" },
      { loc: "/about", changefreq: "monthly", priority: "0.6" },
      { loc: "/contact", changefreq: "monthly", priority: "0.6" },
      { loc: "/disclosure", changefreq: "yearly", priority: "0.3" },
      { loc: "/privacy-policy", changefreq: "yearly", priority: "0.3" },
      { loc: "/terms", changefreq: "yearly", priority: "0.3" },
      { loc: "/shipping-policy", changefreq: "yearly", priority: "0.3" },
      { loc: "/returns-policy", changefreq: "yearly", priority: "0.3" },
    ];

    const urls = staticPages.map(
      (p) => `  <url>
    <loc>${SITE_URL}${p.loc}</loc>
    <changefreq>${p.changefreq}</changefreq>
    <priority>${p.priority}</priority>
  </url>`
    );

    // Add blog posts
    if (posts) {
      for (const post of posts) {
        urls.push(`  <url>
    <loc>${SITE_URL}/blog/${slugify(post.slug)}</loc>
    <lastmod>${new Date(post.updated_at).toISOString().split("T")[0]}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.7</priority>
  </url>`);
      }
    }

    // Add product detail pages — only specific, correctly-tagged Amazon
    // products (same public-display gate as src/lib/affiliate.ts); thin,
    // search-link and placeholder rows stay out of the sitemap.
    const displayable = (x: any) => {
      if (!x.image_url || x.image_url.includes("placeholder")) return false;
      if (/paste your|sitestripe|placeholder|lorem ipsum|affiliate url\s*:/i.test(x.description || "")) return false;
      try {
        const u = new URL(x.affiliate_url);
        return /(^|\.)amazon\.[a-z.]+$/.test(u.hostname) &&
          u.searchParams.get("tag") === "isabelleharti-20" &&
          /\/(dp|gp\/product|gp\/aw\/d)\/[A-Z0-9]{10}/i.test(u.pathname);
      } catch { return false; }
    };
    if (products) {
      for (const product of products.filter(displayable)) {
        urls.push(`  <url>
    <loc>${SITE_URL}/shop/${slugify(product.slug)}</loc>
    <lastmod>${new Date(product.updated_at).toISOString().split("T")[0]}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.7</priority>
  </url>`);
      }
    }

    const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join("\n")}
</urlset>`;

    return new Response(sitemap, {
      headers: {
        "Content-Type": "application/xml",
        "Cache-Control": "public, max-age=3600",
        ...corsHeaders,
      },
    });
  } catch (error) {
    return new Response(`Error generating sitemap: ${error.message}`, {
      status: 500,
      headers: corsHeaders,
    });
  }
});
