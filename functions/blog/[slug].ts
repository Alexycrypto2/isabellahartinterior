// functions/blog/[slug].ts
// Injects each article's own title, description, canonical and Open Graph
// tags into the raw HTML for /blog/:slug, so crawlers see them without
// running JavaScript and without waiting for a redeploy (prerender only
// covers posts that existed at build time). Port of the old Netlify edge
// function netlify/edge-functions/blog-meta.ts. Fail-open: on any problem
// the original asset response is returned untouched.

interface Env {
  ASSETS: { fetch: (input: RequestInfo | URL) => Promise<Response> };
  SUPABASE_URL?: string;
  SUPABASE_ANON_KEY?: string;
  VITE_SUPABASE_URL?: string;
  VITE_SUPABASE_PUBLISHABLE_KEY?: string;
}

const SITE = "https://www.isabellehartinteriors.com";
const DEFAULT_IMAGE = `${SITE}/og-default.png`;

const esc = (s: unknown) =>
  String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const absoluteImage = (raw: string) =>
  /^https?:\/\//.test(raw)
    ? raw
    : raw.startsWith("/") && !raw.startsWith("/src/")
      ? SITE + raw
      : DEFAULT_IMAGE;

export const onRequestGet = async (context: {
  request: Request;
  env: Env;
  params: { slug: string | string[] };
}) => {
  const { request, env } = context;
  const slug = Array.isArray(context.params.slug)
    ? context.params.slug[0]
    : context.params.slug;

  // The page as Pages would serve it without us: prerendered article HTML
  // for posts from build time, SPA shell (via _redirects) for newer ones.
  let response = await env.ASSETS.fetch(request);
  if (response.status === 404) {
    response = await env.ASSETS.fetch(new URL("/index.html", request.url));
  }
  const type = response.headers.get("content-type") || "";
  if (!slug || !type.includes("text/html")) return response;

  const supabaseUrl = env.SUPABASE_URL || env.VITE_SUPABASE_URL;
  const key = env.SUPABASE_ANON_KEY || env.VITE_SUPABASE_PUBLISHABLE_KEY;
  if (!supabaseUrl || !key) return response;

  let post: any = null;
  try {
    const r = await fetch(
      `${supabaseUrl}/rest/v1/blog_posts?select=title,slug,excerpt,meta_title,meta_description,image_url,og_image_url&published=eq.true&slug=eq.${encodeURIComponent(slug)}&limit=1`,
      {
        headers: { apikey: key, Authorization: `Bearer ${key}` },
        // Cache the lookup at the edge for 5 min; new posts appear fast,
        // crawlers don't hammer Supabase.
        cf: { cacheTtl: 300, cacheEverything: true },
      } as RequestInit,
    );
    if (r.ok) post = (await r.json())[0];
  } catch {
    /* fall through */
  }
  if (!post) return response;

  const rawTitle = post.meta_title || post.title;
  const title = esc(
    rawTitle.includes("Isabelle Hart Interiors")
      ? rawTitle
      : `${rawTitle} | Isabelle Hart Interiors`,
  );
  const desc = esc(post.meta_description || post.excerpt || "");
  const canonical = `${SITE}/blog/${post.slug}`;
  const image = esc(absoluteImage(post.og_image_url || post.image_url || ""));

  let html = await response.text();
  // Remove existing generic/prerendered tags, then add the article's own.
  html = html
    .replace(/<title>[\s\S]*?<\/title>/i, "")
    .replace(/<meta\s+name="description"[^>]*>/gi, "")
    .replace(/<link\s+rel="canonical"[^>]*>/gi, "")
    .replace(/<meta\s+property="og:(title|description|url|image|type)"[^>]*>/gi, "")
    .replace(/<meta\s+name="twitter:(title|description|image|card)"[^>]*>/gi, "");

  const tags = `
    <title>${title}</title>
    <meta name="description" content="${desc}" />
    <link rel="canonical" href="${canonical}" />
    <meta property="og:type" content="article" />
    <meta property="og:title" content="${title}" />
    <meta property="og:description" content="${desc}" />
    <meta property="og:url" content="${canonical}" />
    <meta property="og:image" content="${image}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${title}" />
    <meta name="twitter:description" content="${desc}" />
    <meta name="twitter:image" content="${image}" />`;
  html = html.replace(/<head([^>]*)>/i, `<head$1>${tags}`);

  const headers = new Headers(response.headers);
  headers.delete("content-length");
  return new Response(html, { status: response.status, headers });
};
