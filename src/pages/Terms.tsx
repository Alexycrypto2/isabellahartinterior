import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import PageTransition from "@/components/PageTransition";

const Terms = () => {
  return (
    <PageTransition>
      <div className="min-h-screen">
        <Navigation />
        <main className="pt-32 pb-20 bg-background">
          <div className="container mx-auto px-6">
            <div className="max-w-3xl mx-auto">
              <h1 className="font-display text-4xl md:text-5xl font-semibold text-foreground mb-4">
                Terms of Use
              </h1>
              <p className="text-muted-foreground mb-10 text-sm">
                Last updated: December 26, 2026
              </p>
              <div className="prose prose-lg max-w-none text-muted-foreground space-y-6">
                <p className="text-lg leading-relaxed">
                  Welcome to <strong className="text-foreground">Isabelle Hart Interiors</strong> (isabellehartinteriors.com). By visiting or using this website, you agree to these Terms of Use. If you do not agree, please do not use the site.
                </p>

                <h2 className="font-display text-2xl font-medium text-foreground mt-10 mb-4">Editorial Content</h2>
                <p>
                  Our articles, room ideas and styling guides are provided for general inspiration and information. Colours, measurements and product details can vary by screen, supplier and batch, so please check dimensions, materials and care instructions with the seller before buying, and use your own judgement for any home project.
                </p>

                <h2 className="font-display text-2xl font-medium text-foreground mt-10 mb-4">Affiliate Links and Shopping</h2>
                <p>
                  Isabelle Hart Interiors is a participant in the Amazon Services LLC Associates Program. Some links on this site are affiliate links: if you buy through them, we may earn a small commission at no extra cost to you. Prices, ratings and availability shown here can change and are confirmed on the seller's page at the time of purchase. We do not sell, ship or handle returns for products bought through third-party sellers; those purchases are governed by the seller's terms.
                </p>

                <h2 className="font-display text-2xl font-medium text-foreground mt-10 mb-4">Advertising</h2>
                <p>
                  This site may display advertising served by third-party vendors, including Google. How advertising cookies are used, and how to opt out of personalised advertising, is explained in our{" "}
                  <a href="/privacy-policy" className="text-accent hover:underline">Privacy Policy</a>.
                </p>

                <h2 className="font-display text-2xl font-medium text-foreground mt-10 mb-4">Intellectual Property</h2>
                <p>
                  The text, layout and original imagery on this site belong to Isabelle Hart Interiors unless stated otherwise. You may share links to our pages and save images to Pinterest for personal use. Please do not copy whole articles, republish our content as your own, or use it commercially without written permission.
                </p>

                <h2 className="font-display text-2xl font-medium text-foreground mt-10 mb-4">Acceptable Use</h2>
                <p>
                  Please do not misuse the site, attempt to access admin or other visitors' data, submit spam or misleading content, or interfere with the site's operation or security.
                </p>

                <h2 className="font-display text-2xl font-medium text-foreground mt-10 mb-4">External Links</h2>
                <p>
                  We link to third-party websites we believe are useful. We are not responsible for their content, products, prices or privacy practices.
                </p>

                <h2 className="font-display text-2xl font-medium text-foreground mt-10 mb-4">Limitation of Liability</h2>
                <p>
                  The site is provided "as is" without warranties of any kind. To the fullest extent allowed by law, Isabelle Hart Interiors is not liable for losses arising from use of the site or reliance on its content.
                </p>

                <h2 className="font-display text-2xl font-medium text-foreground mt-10 mb-4">Changes to These Terms</h2>
                <p>
                  We may update these Terms from time to time. Changes will be posted on this page with an updated "Last updated" date, and continued use of the site means you accept the updated Terms.
                </p>

                <h2 className="font-display text-2xl font-medium text-foreground mt-10 mb-4">Contact</h2>
                <p>
                  Questions about these Terms? Please{" "}
                  <a href="/contact" className="text-accent hover:underline">contact us</a>.
                </p>
              </div>
            </div>
          </div>
        </main>
        <Footer />
      </div>
    </PageTransition>
  );
};

export default Terms;
