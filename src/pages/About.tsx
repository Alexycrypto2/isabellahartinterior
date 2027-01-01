import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import PageTransition from "@/components/PageTransition";
import Newsletter from "@/components/Newsletter";
import { Heart, Sparkles, Home, Ruler, Palette, ShieldCheck, ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { useSiteSetting } from "@/hooks/useSiteSettings";

const About = () => {
  const { data: aboutSetting } = useSiteSetting('about');
  const about = (aboutSetting?.value || {}) as Record<string, string>;

  return (
    <PageTransition>
      <div className="min-h-screen">
        <Helmet>
          <title>About Isabelle Hart Interiors — Who Writes and Checks Our Guides</title>
          <link rel="canonical" href="https://www.isabellehartinteriors.com/about" />
          <meta name="description" content="Who writes Isabelle Hart Interiors, how we choose and check every decorating guide, and the measurements, palettes and honesty standard behind the journal." />
          <meta property="og:title" content="About Isabelle Hart Interiors" />
          <meta property="og:description" content="Who writes Isabelle Hart Interiors and how we choose and check our guides." />
          <meta property="og:url" content="https://www.isabellehartinteriors.com/about" />
          <meta property="og:type" content="website" />
        </Helmet>
        <Navigation />
      {/* Hero Section */}
      <section className="pt-32 pb-20 bg-muted/30">
        <div className="container mx-auto px-6">
          <div className="max-w-4xl mx-auto text-center">
            <span className="text-label text-accent mb-4 block">Our Story</span>
            <h1 className="font-display text-5xl md:text-7xl font-medium text-display mb-6">
              {about.title ? (
                <>
                  {about.title.split(' ').slice(0, -1).join(' ')}
                  <br />
                  <span className="italic">{about.title.split(' ').slice(-1)[0]}</span>
                </>
              ) : (
                <>
                  Welcome to
                  <br />
                  <span className="italic">Isabelle Hart Interiors</span>
                </>
              )}
            </h1>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
              {about.description || 'An editorial journal of home decor ideas, room-by-room styling, and spaces with warmth and character.'}
            </p>
          </div>
        </div>
      </section>

      {/* Story Section */}
      <section className="py-20 bg-background">
        <div className="container mx-auto px-6">
          <div className="max-w-7xl mx-auto">
            <div className="grid lg:grid-cols-2 gap-16 items-center">
              <div>
                <h2 id="who-writes" className="font-display text-3xl md:text-4xl font-medium text-display mb-6">
                  Who writes Isabelle Hart Interiors
                </h2>
                <p className="text-muted-foreground leading-relaxed mb-6">It started with a love of rooms that feel lived in.</p>
                
                <div className="space-y-6 text-muted-foreground leading-relaxed">
                  <p>
                    I'm Isabelle Hart, the editor behind Isabelle Hart Interiors. Like many of you, I spent
                    years saving rooms that moved me — sunlit linen, worn oak, plaster walls — and wondering
                    what made them feel so quietly right.
                  </p>

                  <p>
                    That curiosity became this journal: a place to study rooms closely, decode the formulas
                    designers use, and translate them into homes with warmth, character, and a point of view.
                  </p>

                  <p>
                    Today I research room-by-room styling guides, designer-approved palettes, and tactile
                    materials, so every story here gives you something real to bring home.
                  </p>
                </div>
              </div>
              
              <div className="relative">
                <div className="bg-gradient-accent rounded-3xl p-10 lg:p-14">
                  <div className="space-y-8">
                    <div className="flex items-start gap-4">
                      <div className="w-12 h-12 rounded-full bg-accent/20 flex items-center justify-center flex-shrink-0">
                        <Heart className="w-6 h-6 text-accent" />
                      </div>
                      <div>
                        <h3 className="font-display text-xl font-medium mb-2">Thoughtfully Curated</h3>
                        <p className="text-muted-foreground text-sm">
                          Every piece and palette is chosen for craft, texture, and longevity.
                        </p>
                      </div>
                    </div>
                    
                    <div className="flex items-start gap-4">
                      <div className="w-12 h-12 rounded-full bg-accent/20 flex items-center justify-center flex-shrink-0">
                        <Sparkles className="w-6 h-6 text-accent" />
                      </div>
                      <div>
                        <h3 className="font-display text-xl font-medium mb-2">Intentional Sourcing</h3>
                        <p className="text-muted-foreground text-sm">
                          A high-low approach: lasting investments paired with accessible accents.
                        </p>
                      </div>
                    </div>
                    
                    <div className="flex items-start gap-4">
                      <div className="w-12 h-12 rounded-full bg-accent/20 flex items-center justify-center flex-shrink-0">
                        <Home className="w-6 h-6 text-accent" />
                      </div>
                      <div>
                        <h3 className="font-display text-xl font-medium mb-2">Designer Formulas</h3>
                        <p className="text-muted-foreground text-sm">
                          Measurements, materials, and palettes you can actually use.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Editorial promise */}
      <section className="py-20 bg-muted/50">
        <div className="container mx-auto px-6">
          <div className="max-w-5xl mx-auto">
            <div className="text-center mb-12">
              <span className="text-label text-accent mb-4 block">Our Editorial Promise</span>
              <h2 className="font-display text-3xl md:text-5xl font-medium text-display mb-6">
                Useful first. Honest always.
              </h2>
              <p className="text-lg text-muted-foreground max-w-3xl mx-auto">
                Every guide on Isabelle Hart Interiors must make sense, offer real value, and sound
                like a person wrote it. If a section does not help you make a better decision for
                your room, it does not belong in the guide.
              </p>
            </div>
            <div className="grid md:grid-cols-3 gap-6">
              <div className="bg-background border border-border rounded-2xl p-8">
                <Ruler className="w-7 h-7 text-accent mb-4" />
                <h3 className="font-display text-xl font-medium mb-3">Measurements, not vague advice</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Rug sizes, curtain heights, lamp placement and walking space are given in real
                  numbers you can check with a tape measure before you buy anything.
                </p>
              </div>
              <div className="bg-background border border-border rounded-2xl p-8">
                <Palette className="w-7 h-7 text-accent mb-4" />
                <h3 className="font-display text-xl font-medium mb-3">Palettes with a reason</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Colours are built as a balance — a calm base, a supporting tone, and one accent
                  repeated with intention — so a room looks planned, not assembled by accident.
                </p>
              </div>
              <div className="bg-background border border-border rounded-2xl p-8">
                <ShieldCheck className="w-7 h-7 text-accent mb-4" />
                <h3 className="font-display text-xl font-medium mb-3">Nothing made up</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  We do not invent prices, reviews, ratings or results. Product prices change, so
                  we link you to the retailer for the current price instead of printing a number
                  that may already be wrong.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How guides are made */}
      <section className="py-20 bg-background">
        <div className="container mx-auto px-6">
          <div className="max-w-3xl mx-auto">
            <span className="text-label text-accent mb-4 block text-center">How We Choose and Check Our Guides</span>
            <h2 id="how-we-choose-and-check" className="font-display text-3xl md:text-4xl font-medium text-display mb-8 text-center">
              How we choose and check our guides
            </h2>
            <p className="text-center text-muted-foreground mb-8">Researched, structured, and checked before publishing.</p>
            <div className="space-y-6 text-muted-foreground leading-relaxed">
              <p>
                Each guide starts with what people are actually searching for — a room, a style,
                and a real problem, such as a small bedroom that feels cramped or a living room
                that goes cold after Christmas. We then build the guide around numbered ideas,
                each with the measurements, colours and mistakes to avoid that make the idea work
                in a real home.
              </p>
              <p>
                Isabelle Hart Interiors is an AI-assisted editorial journal. We use digital tools,
                including AI, to help research topics, draft and illustrate guides. Every guide is
                then edited to our standard: the title must match what the article delivers, counts
                must be exact, images must match the section they sit in, and anything that reads
                as filler is rewritten or cut.
              </p>
              <p>
                Room images on this site are editorial inspiration. They show the palette, layout
                and mood a guide describes; they are not photographs of the exact products linked.
                Where we link products, the Shop the Look section gathers similar pieces that match
                the guide, and our{" "}
                <Link to="/disclosure" className="text-accent underline underline-offset-4">
                  affiliate disclosure
                </Link>{" "}
                explains how those links work.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Mission Section */}
      <section className="py-20 bg-background">
        <div className="container mx-auto px-6">
          <div className="max-w-3xl mx-auto text-center">
            <span className="text-label text-accent mb-4 block">Our Mission</span>
            <h2 className="font-display text-3xl md:text-5xl font-medium text-display mb-6">
              Homes with warmth, poise, and perspective
            </h2>
            <p className="text-lg text-muted-foreground mb-8">
              I believe everyone deserves to live in a space that brings them joy. Every guide here
              is written to help you shape rooms that feel personal and timeless. Whether you're 
              decorating your first apartment or refreshing your forever home, you'll find something 
              here to inspire you.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <a
                href="https://www.pinterest.com/IsabelleHartInteriors/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-accent text-accent-foreground font-medium hover:opacity-90 transition-opacity"
              >
                Follow on Pinterest @IsabelleHartInteriors
                <ArrowRight className="w-4 h-4" />
              </a>
              <Link
                to="/contact"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full border border-border font-medium hover:bg-muted/50 transition-colors"
              >
                Contact the editor
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Editor note */}
      <section className="py-16 bg-muted/30">
        <div className="container mx-auto px-6">
          <div className="max-w-3xl mx-auto text-center">
            <span className="text-label text-accent mb-4 block">A Note From the Editor</span>
            <p className="font-display text-2xl md:text-3xl font-medium text-display leading-snug mb-6">
              &ldquo;A beautiful room is rarely about buying more. It is about the right
              measurements, a palette that repeats with confidence, and light in the right
              places. That is what every guide here is trying to give you.&rdquo;
            </p>
            <p className="text-sm uppercase tracking-[0.18em] text-muted-foreground">
              Isabelle Hart &middot; Editor, Isabelle Hart Interiors
            </p>
          </div>
        </div>
      </section>

      {/* Newsletter */}
      <Newsletter />

      {/* Affiliate Disclosure */}
      <section className="py-12 bg-muted/30">
        <div className="container mx-auto px-6">
          <div className="max-w-3xl mx-auto text-center">
            <h3 className="font-display text-xl font-medium mb-4">Affiliate Disclosure</h3>
            <p className="text-sm text-muted-foreground">
              Isabelle Hart Interiors is a participant in the Amazon Services LLC Associates Program, 
              an affiliate advertising program designed to provide a means for sites to earn 
              advertising fees by advertising and linking to Amazon.com. This means I may earn 
              a small commission when you purchase through my links, at no extra cost to you. 
              This helps support the site and allows me to keep publishing in-depth design stories. Read the full <Link to="/disclosure" className="text-accent underline underline-offset-4">affiliate disclosure</Link>.
            </p>
          </div>
        </div>
      </section>

      <Footer />
      </div>
    </PageTransition>
  );
};

export default About;
