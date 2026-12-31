# Master Fix List

## 1. Authentication & Custom Domain (top priority)
- [x] Add `PASSWORD_RECOVERY` event listener in AuthContext.tsx so reset links always route to `/reset-password`
- [x] Update `public/sitemap.xml`, `robots.txt`, and dynamic sitemap function to the canonical host `https://www.isabellehartinteriors.com` (apex 301s to www on Netlify)
- [ ] (User-side) Add custom domains to backend Auth Redirect URLs + set Site URL (instructions given)

## 2. Homepage fixes (rated 7.5/10)
- [x] Fix Rooms grid gap: 6 cards in 4-col grid leaves 2 empty slots — use 3 cols or add "View all rooms" tile
- [x] Resolve duplicate email capture: "Free Design Guide" popup overlaps Sunday Letter signup + footer; disable popup for now
- [ ] Replace/regenerate first story image (busy orange fall collage) to match calm editorial palette
- [x] Add keyword-bearing supporting line for SEO (e.g. "Home decor ideas, room-by-room styling guides, and interior design tips")
- [x] Fix "Inside this issue" teasers: link to real articles or retitle as section links

## 3. Blog upgrades
- [x] AI writer hardening: 1,800+ word floor, 250+ words per chapter, auto re-try under 1,200 words
- [x] "Re-expand to Rank #1 Guide" button + word counter in Blog Editor
- [x] Build-time prerendering for homepage + every /blog/:slug (scripts/prerender.ts)
- [x] Multi-image writer: new AI posts get hero + 4 section photos + palette board + tall pin
- [x] In-Article Image Studio: per-image regenerate/replace panel; 6–9 images per post (hero, 4–6 section images, palette board, tall pin), per-image regenerate/replace, SEO alt-text
- [ ] Featured-snippet answer box styling + Designer's note styling on article page
- [x] Netlify edge function injects per-article title/canonical/OG tags on /blog/* (no redeploy needed for tags)

## 4. SEO & AI tooling (planned)
- [ ] Live Google SERP Intelligence for SEO Doctor (competitor benchmark, content gap, live indexing checker)
- [x] Magic Hour added as an image provider in Admin Settings (needs user API key)

- [x] Claude 3.7 / 3.5 Sonnet one-click presets in Admin Settings

## 5. Additional backlog
- [ ] Global search dropdown deep-linking across articles, rooms, and styles

- [ ] Domain alignment: finalize primary address across sitemaps, canonicals, meta tags
- [ ] Article-page paragraph spacing fix (verify)
- [ ] AdminBlogPosts catalog health badges
- [ ] Blog.tsx editorial cover + multi-column card redesign
- [ ] About page: replace old affiliate-store wording

## Done (this roadmap's first pass)
- [x] Reframe public navigation and homepage around editorial discovery
- [x] Replace storefront hero with split editorial lead and real article content
- [x] Replace product/social-proof homepage sections with editorial features and room index
- [x] Refine newsletter, footer, and design tokens for Paper & Ink / Instrument Serif + Work Sans
- [x] Validate homepage, article routes, and responsive layout
- [x] Netlify edge function wired in netlify.toml for /blog/*

## Publishing log
- 2026-12-21: Interior Design Styles post published in admin; production rebuild triggered so the sitemap and prerender include /blog/interior-design-styles.
- 2026-12-21: Dining Room Decor post published in admin; production rebuild triggered so the sitemap and prerender include /blog/dining-room-decor-ideas.
- 2026-12-22: Cozy Bedroom post published in admin; production rebuild triggered so the sitemap and prerender include /blog/cozy-bedroom-ideas.
- [x] 2026-12-22 Small Bedroom upgraded to 17-room gallery format; rebuild for prerender/sitemap.
- 2026-12-22: Gallery upgrades (Kitchen, January Reset, Entryway, Dining, Cozy Living 27→17, Small Apartment 19→17, Organic Modern, Warm Minimalist) and new Small Bathroom + Powder Room posts published in admin; production rebuild triggered so sitemap/prerender include /blog/small-bathroom-decor-ideas and /blog/powder-room-ideas with corrected titles.
- 2026-12-23: Valentine Bedroom post published in admin; disclosure/quick-answer label fix + production rebuild triggered so sitemap/prerender include /blog/valentine-bedroom-ideas.
- 2026-12-25: All 21 blog rewrite bodies saved in admin; production rebuild triggered so sitemap lastmod and prerender match the saved bodies for every /blog/ post.
- 2026-12-25: Final admin pass saved (Interior Styles 12/12 images, Nature retitled to 9-count, DIY meta completed, meta title suffix cleanup); production rebuild triggered so sitemap lastmod and prerender match the saved bodies.
- 2026-12-28: Laundry Room Ideas post published in admin (15 rooms, 15 body images + hero); production rebuild triggered so sitemap/prerender include /blog/laundry-room-ideas.
- 2026-12-29: Guest Bedroom Ideas post published in admin (15 rooms, 15 body images + hero); production rebuild triggered so sitemap/prerender include /blog/guest-bedroom-ideas.
- [x] 2026-12-30 Published how-to blog /blog/how-to-make-small-bedroom-look-bigger (rotation: how-to/rules after Dec 29 gallery); rebuild for sitemap/prerender.
- [x] 2026-12-31 Published copy-the-look blog /blog/entryway-console-table-decor (rotation: copy-the-look after Dec 30 how-to); rebuild for sitemap/prerender.
