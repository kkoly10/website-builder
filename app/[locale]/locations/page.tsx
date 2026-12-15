import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import CustomerHeading from "@/components/site/CustomerHeading";
import StructuredData from "@/components/seo/StructuredData";
import { breadcrumbListNode, siteGraph } from "@/lib/seo/structuredData";
import { LOCATIONS } from "@/lib/seo/locations";
import { routing } from "@/i18n/routing";
import { englishOnlyAlternates } from "@/lib/seo/englishOnlyMetadata";

export const dynamic = "force-dynamic";

// City landing pages and the /locations index target English-speaking
// buyers in the DMV (and US/CA/GB remote). See the city page for the
// rationale behind 404'ing non-English locales rather than serving
// untranslated English at /fr/ /es/ URLs.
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
      alternates: englishOnlyAlternates("/locations"),
    };
  }
  const title = "Locations we serve — DMV, US, Canada, UK | CrecyStudio";
  const description =
    "CrecyStudio serves clients across the DMV (Stafford, Fredericksburg, Richmond, DC, Maryland) and remotely across the US, Canada, and UK. Browse the cities we serve.";
  return {
    title,
    description,
    alternates: englishOnlyAlternates("/locations"),
    openGraph: { title, description, url: "/locations", locale: "en_US", alternateLocale: [] },
    twitter: { title, description },
  };
}

export default async function LocationsIndexPage({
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
      { name: "Locations", url: "/locations" },
    ]),
  ]);

  return (
    <>
      <StructuredData graph={graph} />
      <div className="customerFrame">
        <CustomerHeading title="Where we work" description="CrecyStudio is based in Stafford, Virginia. We work in person across Virginia, Washington, DC, and Maryland, and remotely across the US, Canada, and UK." />
        <h2 className="customerSectionTitle">DMV cities &amp; areas</h2>
        <div className="customerList">
          {LOCATIONS.map((location) => (
            <Link
              key={location.slug}
              href={`/locations/${location.slug}`}
            >
              <h3>{location.shortName}</h3>
              <p>
                {location.distanceFromHomeMiles == null
                  ? "Our home base."
                  : `~${location.distanceFromHomeMiles} mi from Stafford.`}
              </p>
            </Link>
          ))}
        </div>

        <section className="customerSection customerDocument">
          <h2 className="customerSectionTitle">Working remotely</h2>
          <p>Remote clients use the same project workspace to review scope, milestones, and progress.</p>
          <div className="customerActions">
            <Link href="/start" className="btn btnPrimary">Book a call</Link>
            <Link href="/contact" className="customerActionLink">Send a message</Link>
          </div>
        </section>
      </div>
    </>
  );
}
