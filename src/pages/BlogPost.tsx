import { useParams, Link } from "react-router-dom";
import { useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";
import DOMPurify from "dompurify";
import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import PinterestSaveButton from "@/components/PinterestSaveButton";
import PageTransition from "@/components/PageTransition";
import ShopTheLookInline from "@/components/ShopTheLookInline";
import BlogComments from "@/components/BlogComments";
import JsonLd from "@/components/JsonLd";
import FaqAccordion from "@/components/blog/FaqAccordion";
import GlanceBox from "@/components/blog/GlanceBox";
import { parseFaq } from "@/lib/faq";
import { parseGlance } from "@/lib/glance";
import { useBlogPostBySlug, usePublishedBlogPosts } from "@/hooks/useBlogPosts";
import { ArrowLeft, Calendar, ChevronRight, Clock } from "lucide-react";
import { AUTHOR_NAME, AUTHOR_URL, SITE, breadcrumbItems, breadcrumbJsonLd, canonicalAuthor, latestDate, metaDescription, metaTitle, methodologyHtml, quickAnswerFor, showUpdated } from "@/lib/seo";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { trackBlogView } from "@/lib/analytics";
import { resolveImageUrl } from "@/lib/imageResolver";
import logoIsabelleHart from "@/assets/logo-isabelle-hart.png";

const BlogPost = () => {
  const { slug } = useParams<{ slug: string }>();
  const { data: post, isLoading, error } = useBlogPostBySlug(slug || '');
  const { data: allPosts } = usePublishedBlogPosts();
  const [progress, setProgress] = useState(0);
  useEffect(() => {
    const onScroll = () => {
      const h = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(h > 0 ? Math.min(100, (window.scrollY / h) * 100) : 0);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Track blog view
  useEffect(() => {
    if (post) {
      trackBlogView(post.id, post.title);
    }
  }, [post]);

  const blogOgTitle = post ? post.title : "";
  const blogOgDescription = post ? post.excerpt : "";
  const rawOgImage = post?.og_image_url || post?.image_url || "";
  const blogOgImage = /^https?:\/\//.test(rawOgImage)
    ? rawOgImage
    : rawOgImage.startsWith("/") && !rawOgImage.startsWith("/src/")
      ? `https://www.isabellehartinteriors.com${rawOgImage}`
      : "https://www.isabellehartinteriors.com/og-default.png";
  

  // Make TOC collapsible on mobile — toggle toc-open class
  useEffect(() => {
    const tocEl = document.querySelector('.blog-toc');
    if (!tocEl) return;

    // Start open on desktop, closed on mobile
    if (window.innerWidth > 768) {
      tocEl.classList.add('toc-open');
    }

    const handleClick = (e: Event) => {
      const target = e.target as HTMLElement;
      // Toggle when clicking the TOC header (first <p>)
      if (target.tagName === 'P' || target.closest('.blog-toc > p')) {
        tocEl.classList.toggle('toc-open');
      }
    };

    tocEl.addEventListener('click', handleClick);
    // Add cursor pointer to the header on mobile
    const header = tocEl.querySelector(':scope > p');
    if (header && window.innerWidth <= 768) {
      (header as HTMLElement).style.cursor = 'pointer';
      header.innerHTML = header.innerHTML + ' <span style="float:right;font-size:12px;">▼</span>';
    }

    return () => tocEl.removeEventListener('click', handleClick);
  }, [post]);

  if (isLoading) {
    return (
      <div className="min-h-screen">
        <Navigation />
        <div className="pt-32 pb-32 container mx-auto px-6">
          <div className="max-w-4xl mx-auto space-y-6">
            <Skeleton className="h-8 w-32" />
            <Skeleton className="h-12 w-3/4" />
            <Skeleton className="h-6 w-1/2" />
            <Skeleton className="aspect-video rounded-2xl" />
            <div className="space-y-4">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-3/4" />
            </div>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  if (error || !post) {
    return (
      <div className="min-h-screen">
        <Navigation />
        <div className="pt-32 pb-32 container mx-auto px-6 text-center">
          <h1 className="font-display text-4xl font-medium mb-4">Post Not Found</h1>
          <p className="text-muted-foreground mb-8">
            The article you're looking for doesn't exist.
          </p>
          <Link to="/blog">
            <Button variant="outline" className="rounded-full">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Blog
            </Button>
          </Link>
        </div>
        <Footer />
      </div>
    );
  }

  /**
   * SECURITY: Content rendering with XSS protection
   */
  const sanitizeHtml = (html: string): string => {
    const sanitized = DOMPurify.sanitize(html, {
      ALLOWED_TAGS: ['h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'p', 'br', 'strong', 'em', 'ul', 'ol', 'li', 'a', 'img', 'blockquote', 'div', 'span', 'table', 'thead', 'tbody', 'tr', 'th', 'td', 'figure', 'figcaption'],
      ALLOWED_ATTR: ['href', 'src', 'alt', 'class', 'target', 'rel', 'style', 'loading', 'id'],
    });
    const rendered = sanitized
      .replace(/src="(\/?(src\/assets\/[^"]+))"/g, (_match, path) => {
        return `src="${resolveImageUrl(path)}"`;
      })
      .replace(/<img /g, '<img loading="lazy" ');

    // Tag Keep Reading and FAQ sections so each can be styled as one
    // premium card. Editors may store their rows as a list, paragraphs,
    // or a mixture, so tag every sibling until the next H2.
    if (typeof DOMParser === 'undefined') return rendered;
    const doc = new DOMParser().parseFromString(rendered, 'text/html');
    const normalizeHeading = (value: string | null) =>
      (value ?? '').trim().toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
    const tagSection = (
      headingText: string,
      titleClass: string,
      itemClass: string,
      lastClass: string,
    ) => {
      const heading = Array.from(doc.querySelectorAll('h2')).find(
        (item) => normalizeHeading(item.textContent) === headingText,
      );
      if (!heading) return;
      const items: Element[] = [];
      let sibling = heading.nextElementSibling;
      while (sibling && sibling.tagName !== 'H2') {
        if ((sibling.textContent ?? '').trim() || sibling.querySelector('img')) {
          items.push(sibling);
        }
        sibling = sibling.nextElementSibling;
      }
      if (!items.length) return;
      heading.classList.add(titleClass);
      items.forEach((item, index) => {
        item.classList.add(itemClass);
        if (item.tagName === 'UL' || item.tagName === 'OL') {
          item.classList.add(`${itemClass}-list`);
        }
        if (item.tagName === 'H3') item.classList.add(`${itemClass}-question`);
        if (index === items.length - 1) item.classList.add(lastClass);
      });
    };
    tagSection('keep reading', 'keep-reading-title', 'keep-reading-item', 'keep-reading-item-last');
    // Label by actual text, never by position: some posts start with
    // Quick answer and have no disclosure paragraph, so first-paragraph
    // styling mislabelled the quick answer as "Disclosure".
    const paragraphs = Array.from(doc.querySelectorAll('p'));
    const disclosure = paragraphs.find((item) =>
      /^\s*(affiliate\s+)?disclosure\b/i.test(item.textContent ?? ''),
    );
    if (disclosure) {
      disclosure.classList.add('blog-disclosure');
    } else {
      const inserted = doc.createElement('p');
      inserted.classList.add('blog-disclosure');
      inserted.textContent =
        'Disclosure: This post contains affiliate links. If you buy through them, Isabelle Hart Interiors may earn a small commission at no extra cost to you. We only link products that fit the room and palette described.';
      doc.body.insertBefore(inserted, doc.body.firstChild);
    }
    const quickHeading = Array.from(doc.querySelectorAll('h2')).find((item) =>
      ['quick answer', 'the short answer', 'short answer'].includes(normalizeHeading(item.textContent)),
    );
    const quickAnswer = quickHeading?.nextElementSibling;
    if (quickAnswer?.tagName === 'P') quickAnswer.classList.add('blog-quick-answer');
    // Keep Reading thumbnails: match /blog/<slug> to hero, hub fallback entryway
    const hubPost = allPosts?.find((item) => item.slug === 'entryway-ideas');
    doc.querySelectorAll('.keep-reading-item a').forEach((anchor) => {
      const href = anchor.getAttribute('href') || '';
      const match = href.match(/\/blog\/([^/?#]+)/);
      const linked = match ? allPosts?.find((item) => item.slug === match[1]) : hubPost;
      const src = linked?.image_url ? resolveImageUrl(linked.image_url) : '';
      if (!src || anchor.querySelector('img')) return;
      const img = doc.createElement('img');
      img.setAttribute('src', src); img.setAttribute('alt', ''); img.setAttribute('loading','lazy');
      img.classList.add('keep-reading-thumb');
      const label = doc.createElement('span'); label.classList.add('keep-reading-label');
      while (anchor.firstChild) label.appendChild(anchor.firstChild);
      anchor.appendChild(img); anchor.appendChild(label);
      anchor.classList.add('keep-reading-link');
      anchor.closest('.keep-reading-item, li')?.classList.add('has-keep-thumb');
    });
    // Quick answer: posts published without one get the bespoke answer
    // written for them in lib/seo, placed right after the disclosure.
    const hasQuick = Array.from(doc.querySelectorAll('h2')).some((item) =>
      ['quick answer', 'the short answer', 'short answer'].includes(normalizeHeading(item.textContent)),
    );
    const quickText = hasQuick ? '' : quickAnswerFor(post.slug);
    if (quickText) {
      const h = doc.createElement('h2'); h.textContent = 'Quick answer';
      const para = doc.createElement('p'); para.classList.add('blog-quick-answer'); para.textContent = quickText;
      const anchor = doc.querySelector('.blog-disclosure');
      if (anchor?.nextSibling) { doc.body.insertBefore(para, anchor.nextSibling); doc.body.insertBefore(h, para); }
      else { doc.body.insertBefore(para, doc.body.firstChild); doc.body.insertBefore(h, para); }
    }
    // Methodology on every guide, before the FAQ / Keep Reading section.
    if (!Array.from(doc.querySelectorAll('h2')).some((item) => normalizeHeading(item.textContent).startsWith('how we chose'))) {
      const tpl = doc.createElement('template');
      tpl.innerHTML = methodologyHtml(post.room, post.category);
      const faqHeading = Array.from(doc.querySelectorAll('h2')).find((item) => {
        const n = normalizeHeading(item.textContent);
        return n === 'faq' || n.includes('frequently asked questions') || n.endsWith(' questions') || n.startsWith('questions ') || n === 'keep reading';
      });
      Array.from(tpl.content.childNodes).forEach((node) => {
        if (faqHeading) doc.body.insertBefore(node, faqHeading); else doc.body.appendChild(node);
      });
    }
    return doc.body.innerHTML;
  };

  const relatedPosts = (() => {
    if (!allPosts) return [];
    const others = allPosts.filter(p => p.id !== post.id);
    const sameRoomOrStyle = others.filter(p =>
      (post.room && p.room === post.room) || (post.style && p.style === post.style)
    );
    const sameCategory = others.filter(p => p.category === post.category && !sameRoomOrStyle.includes(p));
    const differentCategory = others.filter(p => p.category !== post.category && !sameRoomOrStyle.includes(p));
    return [...sameRoomOrStyle, ...sameCategory, ...differentCategory].slice(0, 3);
  })();

  const parsedFaq = parseFaq(sanitizeHtml(post.content));
  const parsedGlance = parseGlance(parsedFaq.beforeHtml);
  const faqItems = parsedFaq.faqs.map((f) => ({ question: f.question, answer: f.answerText }));

  const articleJsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: post.title,
    description: post.excerpt,
    image: resolveImageUrl(post.image_url),
    datePublished: post.created_at,
    dateModified: latestDate(post.created_at, post.updated_at),
    author: {
      "@type": "Person",
      name: AUTHOR_NAME,
      url: AUTHOR_URL,
    },
    publisher: {
      "@type": "Organization",
      name: "Isabelle Hart Interiors",
      url: SITE,
      logo: { "@type": "ImageObject", url: `${SITE}/og-default.png` },
    },
    articleSection: post.category,
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": window.location.href,
    },
  };

  // FAQ Schema JSON-LD
  const faqJsonLd = faqItems.length > 0 ? {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqItems.map(faq => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: faq.answer,
      },
    })),
  } : null;

  return (
    <PageTransition>
      <div className="min-h-screen">
        <Helmet>
          <title>{metaTitle(post.slug, post.meta_title, post.title)}</title>
          <link rel="canonical" href={`https://www.isabellehartinteriors.com/blog/${post.slug}`} />
          <meta property="og:url" content={`https://www.isabellehartinteriors.com/blog/${post.slug}`} />
          <meta property="og:type" content="article" />
          <meta property="og:title" content={blogOgTitle} />
          <meta property="og:description" content={blogOgDescription} />
          <meta property="og:image" content={blogOgImage} />
          <meta property="og:site_name" content="Isabelle Hart Interiors" />
          <meta property="article:published_time" content={post.created_at} />
          <meta property="article:modified_time" content={latestDate(post.created_at, post.updated_at)} />
          <meta property="article:author" content={AUTHOR_NAME} />
          <meta property="article:section" content={post.category} />
          <meta name="twitter:card" content="summary_large_image" />
          <meta name="twitter:title" content={blogOgTitle} />
          <meta name="twitter:description" content={blogOgDescription} />
          <meta name="twitter:image" content={blogOgImage} />
          <meta name="pinterest:title" content={post.pinterest_title || blogOgTitle} />
          <meta name="pinterest:description" content={post.pinterest_description || `${blogOgTitle} | Home styling tips from Isabelle Hart Interiors`} />
          <meta name="description" content={metaDescription(post.slug, post.meta_description, post.excerpt)} />
        </Helmet>
        <div className="fixed left-0 top-0 z-[60] h-0.5 bg-accent transition-[width]" style={{ width: `${progress}%` }} aria-hidden />
        <Navigation />
        <JsonLd data={articleJsonLd} />
        <JsonLd data={breadcrumbJsonLd(post.slug, post.title, post.room)} />
        {faqJsonLd && <JsonLd data={faqJsonLd} />}

      {/* Hero Section */}
      <section className="pt-24 pb-6 md:pt-32 md:pb-8">
        <div className="container mx-auto px-5 md:px-6">
          <div className="max-w-4xl mx-auto md:text-center">
            <nav aria-label="Breadcrumb" className="mb-8 flex flex-wrap items-center gap-1 text-sm text-muted-foreground md:justify-center">
              {breadcrumbItems(post.slug, post.title, post.room).map((item, i, arr) => (
                <span key={item.url} className="inline-flex items-center gap-1">
                  {i > 0 && <ChevronRight className="h-3.5 w-3.5" aria-hidden />}
                  {i === arr.length - 1 ? (
                    <span aria-current="page" className="max-w-[16rem] truncate text-foreground">{item.name}</span>
                  ) : (
                    <Link to={item.url.replace(SITE, '') || '/'} className="hover:text-primary hover:underline">{item.name}</Link>
                  )}
                </span>
              ))}
            </nav>
            
            <div className="mb-4 flex flex-wrap items-center gap-2 md:justify-center">
              <span className="category-badge inline-block">{post.category}</span>
              {post.room && <Link to={`/rooms/${post.room}`} className="text-xs uppercase tracking-[0.14em] text-accent hover:underline">{post.room.replace(/-/g, ' ')}</Link>}
              {post.style && <Link to={`/style-guides/${post.style}`} className="text-xs uppercase tracking-[0.14em] text-accent hover:underline">{post.style.replace(/-/g, ' ')}</Link>}
            </div>
            
            <h1 className="text-display text-[2.4rem] font-normal leading-[1.05] mb-5 md:text-6xl lg:text-7xl">
              {post.title}
            </h1>
            
            <p className="font-script text-xl italic text-muted-foreground mb-7 md:text-2xl md:max-w-2xl md:mx-auto">
              {post.excerpt}
            </p>
            
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-muted-foreground pb-6 border-b md:justify-center md:pb-8 border-border">
              <div className="flex items-center gap-2">
                <img src={logoIsabelleHart} alt="" className="h-8 w-8 rounded-full border border-border bg-background object-contain p-0.5" loading="lazy" />
                <span>Posted by <Link to="/about" className="font-medium text-foreground hover:underline">{canonicalAuthor(post.author)}</Link></span>
              </div>
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4" />
                <span>Published <time dateTime={post.created_at}>{new Date(post.created_at).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}</time>
                {showUpdated(post.created_at, post.updated_at) && <> · Updated <time dateTime={post.updated_at}>{new Date(post.updated_at).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}</time></>}</span>
              </div>
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4" />
                <span>{post.read_time}</span>
              </div>
              <div className="flex items-center gap-2">
                <PinterestSaveButton
                  imageUrl={resolveImageUrl(post.image_url)}
                  description={post.pinterest_description || `${post.title} | Home Styling Tips from Isabelle Hart Interiors`}
                  url={window.location.href}
                  size="small"
                />
                <span>Save</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Image */}
      {post.image_url && (
        <section className="pb-10 md:pb-14">
          <div className="container mx-auto px-0 md:px-6">
            <div className="max-w-5xl mx-auto relative">
              <img 
                src={resolveImageUrl(post.image_url)} 
                alt={`${post.title} - ${post.category} styling tips by ${post.author}`}
                className="w-full aspect-[4/3] object-cover md:aspect-[1200/630]"
                fetchPriority="high"
              />
              <div className="absolute top-4 right-4">
                <PinterestSaveButton
                  imageUrl={resolveImageUrl(post.image_url)}
                  description={post.pinterest_description || `${post.title} | Home Styling Tips from Isabelle Hart Interiors`}
                  url={window.location.href}
                  size="medium"
                />
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Content */}
      <section className="pb-12">
        <div className="container mx-auto px-5 md:px-6">
          <article className="max-w-3xl mx-auto prose prose-base md:prose-lg prose-headings:font-display prose-headings:font-medium prose-a:text-accent blog-content editorial-article">
            <div dangerouslySetInnerHTML={{ __html: parsedGlance.beforeHtml }} />
            {parsedGlance.items.length > 0 && <GlanceBox heading={parsedGlance.heading} items={parsedGlance.items} />}
            {parsedGlance.afterHtml && <div dangerouslySetInnerHTML={{ __html: parsedGlance.afterHtml }} />}
            {parsedFaq.faqs.length > 0 && <FaqAccordion heading={parsedFaq.heading} introHtml={parsedFaq.introHtml} faqs={parsedFaq.faqs} slug={post.slug} />}
            {parsedFaq.afterHtml && <div dangerouslySetInnerHTML={{ __html: parsedFaq.afterHtml }} />}
          </article>

          {/* Shop the Look — one matched box only */}
          <div className="max-w-3xl mx-auto">
            <ShopTheLookInline
              blogTitle={post.title}
              blogContent={post.content}
              category={post.category}
              blogSlug={post.slug}
            />
          </div>

          {/* Author / editor box */}
          <aside className="max-w-3xl mx-auto mt-14 border border-border bg-muted/30 rounded-2xl p-6 md:p-8">
            <div className="flex flex-col sm:flex-row items-start gap-5">
              <img
                src={logoIsabelleHart}
                alt="Isabelle Hart Interiors logo"
                className="w-20 h-20 rounded-full object-contain bg-background border border-border p-2 shrink-0"
                loading="lazy"
              />
              <div>
                <p className="text-xs uppercase tracking-[0.18em] text-accent mb-2">Who writes Isabelle Hart Interiors</p>
                <h2 className="font-display text-2xl font-medium text-display mb-2">
                  Isabelle Hart Interiors
                </h2>
                <p className="text-sm text-muted-foreground leading-relaxed mb-4">
                  An editorial journal of room-by-room decorating guides, built on real
                  measurements, honest palettes and nothing made up. Guides are researched,
                  AI-assisted and edited to our standard before publishing.
                </p>
                <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
                  <Link to="/about" className="text-accent underline underline-offset-4 hover:opacity-80">
                    About the editor and how we check our guides
                  </Link>
                  <a
                    href="https://www.pinterest.com/IsabelleHartInteriors/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-accent underline underline-offset-4 hover:opacity-80"
                  >
                    Pinterest @IsabelleHartInteriors
                  </a>
                  <Link to="/disclosure" className="text-accent underline underline-offset-4 hover:opacity-80">
                    Affiliate disclosure
                  </Link>
                </div>
              </div>
            </div>
          </aside>

          {/* Comments Section */}
          <div className="max-w-3xl mx-auto mt-16">
            <BlogComments blogPostId={post.id} />
          </div>
        </div>
      </section>

      {/* Related Posts */}
      {relatedPosts.length > 0 && (
        <section className="py-16 bg-muted/30">
          <div className="container mx-auto px-6">
            <div className="max-w-7xl mx-auto">
              <h2 className="text-display text-4xl font-normal text-center mb-3">
                Keep reading
              </h2>
              <p className="text-muted-foreground text-center mb-10">
                More from <span className="font-medium text-foreground">{post.room ? post.room.replace(/-/g, ' ') : post.category}</span> and beyond
              </p>
              <div className="grid md:grid-cols-3 gap-8">
                {relatedPosts.map((relatedPost) => (
                  <Link key={relatedPost.id} to={`/blog/${relatedPost.slug}`} className="group">
                    <div className="overflow-hidden mb-4">
                      {relatedPost.image_url ? (
                        <img 
                          src={resolveImageUrl(relatedPost.image_url)} 
                          alt={`${relatedPost.title} - ${relatedPost.category} home decor tips`}
                          className="w-full aspect-[4/3] object-cover transition-transform duration-700 group-hover:scale-105"
                          loading="lazy"
                        />
                      ) : (
                        <div className="w-full aspect-[4/3] bg-muted flex items-center justify-center">
                          <span className="text-muted-foreground">No image</span>
                        </div>
                      )}
                    </div>
                    <span className="category-badge mb-2 inline-block text-[10px]">{relatedPost.category}</span>
                    <h3 className="font-display text-lg font-medium group-hover:text-primary transition-colors line-clamp-2">
                      {relatedPost.title}
                    </h3>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      <Footer />
      </div>
    </PageTransition>
  );
};

export default BlogPost;
