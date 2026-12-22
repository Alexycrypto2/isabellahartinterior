// Runs after `vite build`: writes static HTML for the homepage and every published
// /blog/:slug so crawlers that don't run JavaScript (Pinterest, social scrapers) see
// the real title, description, canonical, Open Graph tags and article text.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "fs";
import { resolve } from "path";

const SITE = "https://www.isabellehartinteriors.com";
const SUPABASE_URL = process.env.VITE_SUPABASE_URL || "https://hgjqfmechyneaqhipilt.supabase.co";
const KEY = process.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhnanFmbWVjaHluZWFxaGlwaWx0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjcwMTIzNzgsImV4cCI6MjA4MjU4ODM3OH0.GTaIF41veNzl3X29cC9VjEj7uaNK0Ej9s02vZ59HWxE";

const esc = (s = "") => String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const strip = (h = "") => h.replace(/<script[\s\S]*?<\/script>/gi, "").replace(/<style[\s\S]*?<\/style>/gi, "").replace(/\son\w+="[^"]*"/gi, "");

function setHead(html: string, t: { title: string; desc: string; url: string; image?: string; type: string; jsonLd?: object; extraJsonLd?: object }) {
  let out = html
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(t.title)}</title>`)
    .replace(/<meta name="description"[^>]*>/, `<meta name="description" content="${esc(t.desc)}">`)
    .replace(/<link rel="canonical"[^>]*>/, `<link rel="canonical" href="${t.url}" />`)
    .replace(/<meta property="og:title"[^>]*>/, `<meta property="og:title" content="${esc(t.title)}" />`)
    .replace(/<meta property="og:description"[^>]*>/, `<meta property="og:description" content="${esc(t.desc)}" />`)
    .replace(/<meta property="og:type"[^>]*>/, `<meta property="og:type" content="${t.type}" />`)
    .replace(/<meta property="og:url"[^>]*>/, `<meta property="og:url" content="${t.url}" />`)
    .replace(/<meta name="twitter:title"[^>]*>/, `<meta name="twitter:title" content="${esc(t.title)}" />`)
    .replace(/<meta name="twitter:description"[^>]*>/, `<meta name="twitter:description" content="${esc(t.desc)}" />`);
  let extra = "";
  if (t.image) {
    // Replace the branded default share image with the article's own image.
    out = out
      .replace(/<meta property="og:image"[^>]*>/, `<meta property="og:image" content="${esc(t.image)}" />`)
      .replace(/<meta name="twitter:image"[^>]*>/, `<meta name="twitter:image" content="${esc(t.image)}" />`);
  }
  if (t.extraJsonLd) extra += `<script type="application/ld+json">${JSON.stringify(t.extraJsonLd).replace(/</g, "\\u003c")}</script>`;
  if (t.jsonLd) extra += `<script type="application/ld+json">${JSON.stringify(t.jsonLd).replace(/</g, "\\u003c")}</script>`;
  return out.replace("</head>", `${extra}</head>`);
}


const decode = (s = "") => s.replace(/<[^>]*>/g, " ").replace(/&nbsp;/g," ").replace(/&amp;/g,"&").replace(/&quot;/g,'"').replace(/&#39;|&apos;/g,"'").replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/\s+/g," ").trim();
function faqJsonLd(content = "") {
  const items: {question:string;answer:string}[] = [];
  const legacy = /<div class="faq-item"[^>]*>[\s\S]*?<h3[^>]*>([\s\S]*?)<\/h3>([\s\S]*?)<\/div>/gi;
  let m; while ((m = legacy.exec(content))) { const q=decode(m[1]), a=decode(m[2]); if(q&&a) items.push({question:q,answer:a}); }
  if (!items.length) {
    const sec = content.match(/<h2[^>]*>[^<]*(?:frequently asked questions|faq)[^<]*<\/h2>([\s\S]*?)(?=<h2[\s>]|$)/i);
    if (sec) { const re=/<h3[^>]*>([\s\S]*?)<\/h3>([\s\S]*?)(?=<h3[\s>]|$)/gi; while((m=re.exec(sec[1]))){const q=decode(m[1]),a=decode(m[2]); if(q&&a) items.push({question:q,answer:a});}
      if (!items.length) { const re3=/<p[^>]*>([^<]{10,200}\?)\s+([^<]+)<\/p>/gi; while((m=re3.exec(sec[1]))){const q=decode(m[1]),a=decode(m[2]); if(q&&a) items.push({question:q,answer:a});} }
      if (!items.length) { const re2=/<p[^>]*>([^<]*\?)<\/p>([\s\S]*?)(?=<p[^>]*>[^<]*\?<\/p>|$)/gi; while((m=re2.exec(sec[1]))){const q=decode(m[1]),a=decode(m[2]); if(q&&a&&q.length<200) items.push({question:q,answer:a});} } }
  }
  return items.length ? { "@context":"https://schema.org", "@type":"FAQPage", mainEntity: items.map(f=>({"@type":"Question",name:f.question,acceptedAnswer:{"@type":"Answer",text:f.answer}})) } : undefined;
}

async function main() {
  const shellPath = resolve("dist/index.html");
  if (!existsSync(shellPath)) return console.warn("prerender: dist/index.html missing, skipped");
  const shell = readFileSync(shellPath, "utf8");

  const res = await fetch(`${SUPABASE_URL}/rest/v1/blog_posts?select=title,slug,excerpt,content,meta_title,meta_description,image_url,og_image_url,created_at,updated_at&published=eq.true&order=created_at.desc`, {
    headers: { apikey: KEY, Authorization: `Bearer ${KEY}` },
  });
  const posts: any[] = res.ok ? await res.json() : [];

  // Homepage: canonical + list of latest articles as crawlable links
  const list = posts.slice(0, 20).map((p) => `<li><a href="/blog/${p.slug}">${esc(p.title)}</a></li>`).join("");
  writeFileSync(shellPath, shell.replace('<div id="root"></div>', `<div id="root"><main><p>The Isabelle Hart Journal</p><h1>Beautiful spaces, thoughtfully styled.</h1><p>Home decor ideas, room-by-room styling guides, and interior design tips for rooms with warmth, character, and a point of view.</p><ul>${list}</ul></main></div>`));

  for (const p of posts) {
    const url = `${SITE}/blog/${p.slug}`;
    const title = `${p.meta_title || p.title} | Isabelle Hart Interiors`;
    const desc = p.meta_description || p.excerpt || "";
    const rawImage = p.og_image_url || p.image_url || "";
    const image = /^https?:\/\//.test(rawImage) ? rawImage
      : rawImage.startsWith("/") && !rawImage.startsWith("/src/") ? SITE + rawImage
      : `${SITE}/og-default.png`;
    let html = setHead(shell, {
      title, desc, url, image, type: "article",
      extraJsonLd: faqJsonLd(p.content || ""), jsonLd: { "@context": "https://schema.org", "@type": "BlogPosting", "@id": url, headline: p.title, description: desc, image, datePublished: p.created_at, dateModified: p.updated_at || p.created_at, mainEntityOfPage: url, author: { "@type": "Organization", name: "Isabelle Hart Interiors" } },
    });
    // Article text inside #root; React replaces it on load for human visitors.
    html = html.replace('<div id="root"></div>', `<div id="root"><article><h1>${esc(p.title)}</h1>${strip(p.content || "")}</article></div>`);
    const dir = resolve(`dist/blog/${p.slug}`);
    mkdirSync(dir, { recursive: true });
    writeFileSync(`${dir}/index.html`, html);
  }

  // Hub pages: distinct title/description/canonical + crawlable links,
  // so /blog and hubs are not just copies of the homepage shell.
  const articleLinks = posts.map((p) => `<li><a href="/blog/${p.slug}">${esc(p.title)}</a></li>`).join("");
  const roomLinks = ["living-room","bedroom","kitchen","bathroom","dining","home-office","entryway","small-spaces","outdoor"]
    .map((s) => `<li><a href="/rooms/${s}">${s.replace(/-/g, " ")}</a></li>`).join("");
  const styleLinks = ["modern","minimalist","japandi","scandinavian","organic-modern","contemporary","traditional","quiet-luxury","warm-minimalism"]
    .map((s) => `<li><a href="/style-guides/${s}">${s.replace(/-/g, " ")}</a></li>`).join("");
  const hubs = [
    { path: "blog", title: "Home Decor Ideas & Room Styling Guides | Isabelle Hart Interiors", desc: "Home decor ideas, room-by-room styling guides, and interior design tips from the Isabelle Hart Interiors journal.", body: `<h1>The Journal</h1><p>Home decor ideas, room-by-room styling guides, and interior design tips.</p><ul>${articleLinks}</ul>` },
    { path: "decor-ideas", title: "Decor Ideas | Isabelle Hart Interiors", desc: "Practical, beautiful decor ideas for making your home feel more like your own.", body: `<h1>Decor Ideas</h1><p>Practical, beautiful ideas for making your home feel more like your own.</p><ul>${articleLinks}</ul>` },
    { path: "rooms", title: "Rooms | Isabelle Hart Interiors", desc: "An organized library of inspiration, layouts, and decorating guidance for every room.", body: `<h1>Rooms</h1><p>Inspiration, layouts, and decorating guidance for every room.</p><ul>${roomLinks}</ul><ul>${articleLinks}</ul>` },
    { path: "style-guides", title: "Style Guides | Isabelle Hart Interiors", desc: "A considered guide to the interior styles, materials, and moods worth bringing home.", body: `<h1>Style Guides</h1><p>The interior styles, materials, and moods worth bringing home.</p><ul>${styleLinks}</ul><ul>${articleLinks}</ul>` },
    { path: "shop-my-finds", title: "Shop My Finds | Isabelle Hart Interiors", desc: "A thoughtfully edited directory of useful, beautiful pieces for the rooms you live in.", body: `<h1>Shop My Finds</h1><p>A thoughtfully edited directory of useful, beautiful pieces for the rooms you live in.</p><p><a href="/shop">Browse all finds</a></p><ul>${articleLinks}</ul>` },
    { path: "inspiration", title: "Inspiration | Isabelle Hart Interiors", desc: "Interior inspiration, room ideas, and styling details for a home with warmth and character.", body: `<h1>Inspiration</h1><p>Interior inspiration and room ideas for a home with warmth and character.</p><ul>${articleLinks}</ul>` },
  ];
  for (const hub of hubs) {
    const url = `${SITE}/${hub.path}`;
    let html = setHead(shell, { title: hub.title, desc: hub.desc, url, type: "website" });
    html = html.replace('<div id="root"></div>', `<div id="root"><main>${hub.body}</main></div>`);
    const dir = resolve(`dist/${hub.path}`);
    mkdirSync(dir, { recursive: true });
    writeFileSync(`${dir}/index.html`, html);
  }
  console.log(`prerender: wrote homepage + ${posts.length} articles + ${hubs.length} hubs`);
}
main().catch((e) => console.warn("prerender failed", e));
