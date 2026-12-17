# Isabelle Hart Interiors — Agent Rulebook

Approved by Alexy 2026-12-17. Read this + `roadmap.md` before every task.

## Identity
- Public brand: **Isabelle Hart Interiors** (Lovable project/repo names use "isabella" — do not rename those).
- Domain: isabellehartinteriors.com; live host is Netlify behind Cloudflare, `www` is the serving/canonical host (apex 301s to www). Canonicals, sitemap and robots must use `https://www.isabellehartinteriors.com` unless the Netlify primary domain is flipped and verified.
- Repo: Alexycrypto2/isabellahartinterior (public). Never commit secrets; env values live in host/Supabase settings only.
- **Zero Lovable credit:** never prompt/message/edit via Lovable. All work personally in local/GitHub code. One editor at a time; check sync before starting.

## What the site is
Interior design inspiration + AI-assisted editorial publishing: stories/guides by room and style, AI articles/images, configurable writing providers, SEO metadata, blog-topic research, Amazon affiliate roundups. Editorial discovery first, not storefront-first.

## Stack (do not swap without approval)
Vite + React 18 + TypeScript + Tailwind + shadcn-ui, react-router-dom, TanStack Query, framer-motion, TipTap, Supabase (auth/db/edge functions), Bun sitemap/prerender scripts.

## Design law
Paper & Ink: warm white, charcoal ink, soft greige, brushed gold accent (restricted, WCAG AA). Instrument Serif + Work Sans. Calm editorial palette; use existing tokens/components; no new color/font system or redesign without approval.

## Must not break
Public: /, /decor-ideas, /rooms(/:slug), /style-guides(/:slug), /shop-my-finds, /inspiration, /blog(/:slug), /about, /contact, /disclosure, /shop(/:slug), /cart, /auth, /reset-password, policies. Admin /admin/* and /developer stay behind ProtectedAdminRoute.

## Feature law (roadmap.md is backlog law)
Protect: AI writer 1,800+ word floor + retry, prerender + Netlify blog-meta edge tags, multi-image writer/Image Studio (6–9 images/post), admin SEO/Pin/affiliate tools. Content standard: title promise = body delivery, one searched keyword, disclosure on affiliate posts, shop-the-look sources, internal links.

## Change process
Separate branch per change, small diffs, no unrelated refactors, no new admin features before traffic. Build/typecheck/lint before merge; show Alexy diff/result before merge/deploy for user-visible changes. Rollback by revert; never force-push main. Update roadmap.md checkboxes when items land.

## Stale docs
README points to an older Lovable project; DEVELOPER_SETUP.md is generic/wrong. Trust package.json + this file + roadmap.md.
