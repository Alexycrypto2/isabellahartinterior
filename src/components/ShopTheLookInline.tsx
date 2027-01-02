import { ExternalLink, ShoppingBag } from "lucide-react";
import { useActiveProducts } from "@/hooks/useProducts";
import { resolveImageUrl } from "@/lib/imageResolver";
import { withUtm } from "@/lib/utm";
import { trackProductClick } from "@/lib/analytics";

interface ShopTheLookInlineProps {
  blogTitle: string;
  blogContent: string;
  category: string;
  blogSlug?: string;
}

// Words that appear in almost every product name / article and prove nothing.
const STOPWORDS = new Set([
  "the", "and", "for", "with", "from", "this", "that", "your", "you", "are",
  "set", "pack", "piece", "pieces", "home", "decor", "room", "style",
  "modern", "new", "best", "top", "inch", "inches", "large", "small",
  "white", "black", "color", "colour", "design", "look", "guide", "ideas",
]);

// Colour / style words: when the article is about one of these, a product
// carrying the same word is a genuinely strong match.
const STYLE_TERMS = [
  "burgundy", "wine", "merlot", "vintage", "antique", "biophilic",
  "organic", "warm", "earthy", "natural", "rustic", "boho", "farmhouse",
  "minimalist", "cozy", "hygge", "fall", "autumn", "winter", "spring",
  "sage", "olive", "terracotta", "rattan", "linen", "jute", "velvet",
  "brass", "ceramic", "woven", "wooden", "marble", "boucle",
];

// Curated keyword hints per known post. Hints only boost real catalog
// products whose name/description/category contains the word; they never
// invent a product.
const SLUG_HINTS: Record<string, string[]> = {
  "burgundy-home-decor": ["burgundy", "wine", "merlot", "velvet", "brass", "candle", "mirror"],
  "warm-earthy-living-room-ideas": ["rattan", "ceramic", "linen", "earthy", "terracotta", "woven"],
  "nature-decor-spring-textures-organic-home": ["rattan", "linen", "jute", "organic", "natural", "woven"],
  "biophilic-decor-spring-indoor-plants": ["plant", "planter", "rattan", "leaf", "green", "botanical"],
  "vintage-style-antique-decor-sustainable-home": ["vintage", "antique", "brass", "patina", "curated"],
  "diy-home-decor-fall": ["fall", "autumn", "pumpkin", "candle", "cozy"],
};

// Pattern hints so new posts match without a code edit per slug.
// Product-type nouns only: a hint must be a word a real product name carries.
const SLUG_PATTERNS: [RegExp, string[]][] = [
  [/kitchen/, ["runner","canister","board","utensil","spice","towel","pendant","stool","vase","herb","planter","jar","crock"]],
  [/entryway|entry|foyer|hallway/, ["console","mirror","bench","hook","basket","runner","mat","tray","lamp","wreath"]],
  [/small-bedroom/, ["nightstand","lamp","bedding","duvet","pillow","throw","curtain","mirror","storage","basket","headboard"]],
  [/cozy-bedroom|hygge-bedroom/, ["duvet","throw","pillow","candle","lamp","rug","linen","boucle","blanket","curtain"]],
  [/bedroom/, ["duvet","pillow","throw","nightstand","lamp","rug","curtain","bedding"]],
  [/dining/, ["chair","table","runner","placemat","napkin","candle","centerpiece","pendant","chandelier","linen","vase"]],
  [/bathroom|bath/, ["towel","mirror","tray","dispenser","basket","mat","candle","vase","organizer","sconce"]],
  [/valentine/, ["candle","vase","rose","pink","red","heart","throw","pillow","garland","runner","napkin"]],
  [/diy|craft|handmade/, ["paint","wreath","garland","candle","frame","basket","vase","stencil","fabric","ribbon"]],
  [/laundry/, ["basket","baskets","hamper","seagrass","woven","storage","organizer","towel"]],
  [/patio|outdoor|balcony|garden|deck|terrace/, ["rattan","woven","pendant","light","lantern","olive","tree","potted","planter","herb","jute","rug","natural","seagrass","baskets","ceramic","vase","chair","boucle","lounge","outdoor","cushion","umbrella","bistro","bench","stool","tray","candle","throw","pillow","string"]],
];

const tokenize = (text: string): string[] =>
  text
    .toLowerCase()
    .replace(/<[^>]*>/g, " ")
    .replace(/[^a-z0-9\s-]/g, " ")
    .split(/[\s-]+/)
    .filter((w) => w.length > 2 && !STOPWORDS.has(w));

const ShopTheLookInline = ({ blogTitle, blogContent, category, blogSlug }: ShopTheLookInlineProps) => {
  const { data: products } = useActiveProducts();

  if (!products || products.length === 0) return null;

  const titleTerms = new Set(tokenize(blogTitle));
  const bodyTerms = new Set(tokenize(blogContent));
  const contentLower = (blogTitle + " " + blogContent)
    .toLowerCase()
    .replace(/<[^>]*>/g, " ");
  const hints = new Set<string>(blogSlug ? SLUG_HINTS[blogSlug] || [] : []);
  if (blogSlug) for (const [re, words] of SLUG_PATTERNS)
    if (re.test(blogSlug)) words.forEach((w) => hints.add(w));
  const articleStyleTerms = STYLE_TERMS.filter(
    (term) => titleTerms.has(term) || hints.has(term)
  );

  const scored = products
    .map((product) => {
      const nameLower = product.name.toLowerCase();
      const productText = `${product.name} ${product.description || ""} ${product.category}`.toLowerCase();
      const nameTerms = [...new Set(tokenize(product.name))];
      const descTerms = [...new Set(tokenize(product.description || ""))];

      let score = 0;
      let strongSignal = false;

      // Exact product-name phrase mentioned in the article: strongest proof.
      if (nameLower.length > 8 && contentLower.includes(nameLower)) {
        score += 40;
        strongSignal = true;
      }

      let nameOverlap = 0; // distinct name terms seen in title/hints/body
      for (const term of nameTerms) {
        if (titleTerms.has(term)) {
          score += 12;
          nameOverlap += 1;
        } else if (hints.has(term)) {
          score += 10;
          nameOverlap += 1;
        } else if (bodyTerms.has(term)) {
          score += 2;
          nameOverlap += 1;
        }
      }
      // Two independent name-term matches, or the exact phrase above.
      // One shared word ("lamp", "candle") proves nothing on its own.
      if (nameOverlap >= 2) strongSignal = true;

      // Colour/style agreement between article and product.
      for (const term of articleStyleTerms) {
        if (productText.includes(term)) {
          score += 8; // boosts a real match; never qualifies alone
        }
      }

      // Description overlap counts for less, and is capped so long
      // descriptions cannot outscore a true name/style match.
      let descScore = 0;
      for (const term of descTerms) {
        if (titleTerms.has(term) || hints.has(term)) descScore += 3;
      }
      score += Math.min(descScore, 6);

      // Category alone never qualifies a product; it only breaks ties
      // between products that already match the article.
      if (
        score > 0 &&
        product.category &&
        category &&
        (category.toLowerCase().includes(product.category.toLowerCase()) ||
          product.category.toLowerCase().includes(category.toLowerCase()))
      ) {
        score += 2;
      }
      if (score > 0 && product.is_featured) score += 1;

      return { ...product, score, strongSignal };
    })
    // Meaningful relevance only: no random featured/category fallback.
    // If nothing truly matches, the box simply does not render.
    .filter((p) => p.strongSignal && p.score >= 16)
    .sort((a, b) => b.score - a.score);

  // De-duplicate the same product appearing more than once in the catalog.
  const seen = new Set<string>();
  const displayProducts = scored
    .filter((p) => {
      const key = (p.affiliate_url || p.name).toLowerCase().trim();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, 6);

  if (displayProducts.length === 0) return null;

  return (
    <div className="my-10 rounded-2xl border border-border bg-muted/30 p-6">
      <div className="flex items-center gap-2 mb-4">
        <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center">
          <ShoppingBag className="w-3.5 h-3.5 text-primary" />
        </div>
        <h3 className="font-display text-lg font-medium text-foreground">
          Shop the Look
        </h3>
      </div>
      <p className="text-sm text-muted-foreground mb-5">
        Similar pieces that match this guide, gathered in one place.
      </p>

      <div className="grid gap-3 sm:grid-cols-2">
        {displayProducts.map((product) => (
          <a
            key={product.id}
            href={withUtm(product.affiliate_url, "blog", "shop-the-look")}
            target="_blank"
            rel="sponsored nofollow noopener noreferrer"
            onClick={() => trackProductClick(product.id, product.name, "blog", "shop-the-look")}
            className="group flex gap-4 p-3 rounded-xl bg-background border border-border hover:border-primary/30 hover:shadow-sm transition-all duration-200"
          >
            <div className="w-20 h-20 flex-shrink-0 rounded-lg overflow-hidden bg-muted">
              <img
                src={resolveImageUrl(product.image_url)}
                alt={product.name}
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                loading="lazy"
              />
            </div>
            <div className="flex flex-col justify-center min-w-0 flex-1">
              <h4 className="font-medium text-foreground text-sm line-clamp-2 group-hover:text-primary transition-colors">
                {product.name}
              </h4>
              {/* Stored prices/ratings go stale; Amazon shows the live ones. */}
              <span className="text-xs font-medium text-accent mt-1">
                Check price on Amazon
              </span>
            </div>
            <div className="flex items-center flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
              <ExternalLink className="w-4 h-4 text-muted-foreground" />
            </div>
          </a>
        ))}
      </div>

      <p className="text-[10px] text-muted-foreground mt-4">
        As an Amazon Associate, I earn from qualifying purchases.
      </p>
    </div>
  );
};

export default ShopTheLookInline;
