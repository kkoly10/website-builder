import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import CustomerHeading from "@/components/site/CustomerHeading";
import StructuredData from "@/components/seo/StructuredData";
import { breadcrumbListNode, siteGraph } from "@/lib/seo/structuredData";
import { BLOG_POSTS } from "@/lib/blog/posts";
import { routing } from "@/i18n/routing";
import { englishOnlyAlternates } from "@/lib/seo/englishOnlyMetadata";

export const dynamic = "force-dynamic";

// Blog content is English-only for the same reason the city pages are:
// the editorial copy is hand-written and doesn't translate well via
// auto-tools. Non-English locales 404 — sitemap respects this via the
// englishOnly flag set on the blog routes.
function isSupportedLocale(locale: string): boolean {
  return locale === routing.defaultLocale;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) {
    return {
      robots: { index: false, follow: false },
      alternates: englishOnlyAlternates("/blog"),
    };
  }
  const title = "Web & AI Insights for Small Business | CrecyStudio";
  const description =
    "Long-form pieces on AI integration, hiring a web studio, RAG vs fine-tuning, local DMV business tech — written by the founder of CrecyStudio.";
  return {
    title,
    description,
    alternates: englishOnlyAlternates("/blog"),
    openGraph: { title, description, url: "/blog", locale: "en_US", alternateLocale: [] },
    twitter: { title, description },
  };
}

export default async function BlogIndexPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) notFound();
  setRequestLocale(locale);

  const graph = siteGraph([
    breadcrumbListNode([
      { name: "Home", url: "/" },
      { name: "Blog", url: "/blog" },
    ]),
  ]);

  // Sort by publishedAt descending so newest posts surface first. We
  // could sort by updatedAt as a secondary signal but for a small
  // catalog publishedAt is enough.
  const posts = [...BLOG_POSTS].sort((a, b) =>
    b.publishedAt.localeCompare(a.publishedAt)
  );

  return (
    <>
      <StructuredData graph={graph} />
      <div className="customerFrame">
        <CustomerHeading title="Writing on web and AI" description="Scoping checklists, hiring guides, and technical articles for teams making decisions about software. Written by the founder of CrecyStudio." />
        <div className="customerList">
          {posts.map((post) => (
            <Link
              key={post.slug}
              href={`/blog/${post.slug}`}
            >
              <h2>{post.headline}</h2>
              <div className="customerMeta">
                {post.tags.join(" · ")} · {post.readingMinutes} min read
              </div>
              <p>
                {post.lead.length > 180 ? `${post.lead.slice(0, 177)}…` : post.lead}
              </p>
              <time dateTime={post.publishedAt} className="customerListingDate">
                {new Date(post.publishedAt).toLocaleDateString("en-US", {
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                })}
              </time>
            </Link>
          ))}
        </div>

        <section className="customerSection customerDocument">
          <h2 className="customerSectionTitle">Working on something we&apos;ve written about?</h2>
          <p>
            Book a free 20-minute discovery call. Whether it&apos;s an AI
            integration, a custom web app, or a website rescue — we&apos;ll
            walk the scope honestly and tell you what fits.
          </p>
          <div className="customerActions">
            <Link href="/start" className="btn btnPrimary">
              Book a call
            </Link>
            <Link href="/contact" className="customerActionLink">
              Or send a message
            </Link>
          </div>
        </section>
      </div>
    </>
  );
}
