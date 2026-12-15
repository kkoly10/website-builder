import type { Metadata, Viewport } from "next";
import { getLocale, getMessages, getTranslations } from "next-intl/server";
import { NextIntlClientProvider } from "next-intl";
import "./globals.css";
import SiteFooter from "@/components/site/SiteFooter";
import TopNav from "@/components/site/TopNav";
import CookieConsentBanner from "@/components/site/CookieConsentBanner";
import { createSupabaseServerClient, isAdminUser } from "@/lib/supabase/server";
import { routing } from "@/i18n/routing";
import { Analytics } from "@vercel/analytics/next";
import { Archivo, Archivo_Narrow, Fraunces, Manrope, Sora } from "next/font/google";

/* Three faces, three jobs (brand/BRAND.md §3). Loaded through next/font so the
 * files are self-hosted and hashed into the build — the previous
 * `@import url(fonts.googleapis.com)` in globals.css was a render-blocking
 * third-party request on every page, and a transient fetch failure there is a
 * flash of unstyled text in production. */

// Display: marketing headlines only. Variable, so one file covers 400-700.
// `axes` is left at the defaults for SOFT/WONK — a confident editorial serif,
// not a whimsical one.
const fraunces = Fraunces({
  subsets: ["latin"],
  // Variable, with the non-weight axes declared so the display sizes can pin
  // them. Requesting static weights instead drops opsz from the file, and
  // `font-optical-sizing: auto` then silently does nothing — which is exactly
  // what happened on the first pass: the headline rendered at the low optical
  // size (thick, closed, condensed) instead of the display cut. Compared
  // side by side at 64px before choosing; see brand/BRAND.md §3.
  weight: "variable",
  axes: ["SOFT", "WONK", "opsz"],
  style: ["normal", "italic"],
  variable: "--font-fraunces",
  display: "swap",
});

// Body and UI: everything that is not a marketing headline or the wordmark.
const manrope = Manrope({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-manrope",
  display: "swap",
});

// Wordmark only. The logo masters set the lockup in Sora; without it the
// inline SVG falls back to a system sans and the header stops matching the
// brand files. One weight is all the lockup uses.
const sora = Sora({
  subsets: ["latin"],
  weight: ["300", "600", "700"],
  variable: "--font-sora",
  display: "swap",
});

// Public marketing system. The Work in View homepage established Archivo
// Narrow + Archivo as the visual voice; keep Fraunces/Manrope available for
// non-public product surfaces while exposing these variables to public pages.
const archivoPublic = Archivo({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-public-body",
  display: "swap",
});

const archivoNarrowPublic = Archivo_Narrow({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-public-display",
  display: "swap",
});

const fontVars = `${fraunces.variable} ${manrope.variable} ${sora.variable} ${archivoPublic.variable} ${archivoNarrowPublic.variable}`;

// Page-level alternates.languages live in app/[locale]/layout.tsx so they
// reflect the current path (e.g. /websites <-> /fr/websites <-> /es/websites)
// rather than always pointing at the homepage.
export const metadata: Metadata = {
  title: "CrecyStudio | Websites, SaaS, AI & Custom Software",
  description:
    "Independent digital product studio building websites, SaaS products, custom web applications, and production AI systems.",
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://crecystudio.com"),
  openGraph: {
    title: "CrecyStudio | Websites, SaaS, AI & Custom Software",
    description:
      "Independent digital product studio building websites, SaaS products, custom web applications, and production AI systems.",
    url: "/",
    siteName: "CrecyStudio",
    type: "website",
  },
  twitter: {
    // summary_large_image rather than summary because PR 4 ships 1200x630
    // OG images via the file-based opengraph-image.tsx convention; the
    // larger card surface renders those previews properly on X. Setting
    // the type here is harmless until the images ship and avoids a sweep
    // across every page's metadata later.
    card: "summary_large_image",
    title: "CrecyStudio | Websites, SaaS, AI & Custom Software",
    description:
      "Independent digital product studio building websites, SaaS products, custom web applications, and production AI systems.",
  },
  // Search Console / Webmaster Tools verification tokens. Env-driven so
  // the actual values stay in Vercel rather than the repo; the meta tags
  // simply omit when env vars are unset.
  verification: {
    google: process.env.GOOGLE_SITE_VERIFICATION || undefined,
    other: process.env.BING_SITE_VERIFICATION
      ? { "msvalidate.01": process.env.BING_SITE_VERIFICATION }
      : undefined,
  },
};

// Brand accent red — drives the mobile browser chrome on iOS Safari /
// Android Chrome when the site is open. Kept in the viewport export
// (separate from `metadata`) per Next 14+ convention.
export const viewport: Viewport = {
  // Brand vermilion, matching the logo master (crecy-icon.svg).
  themeColor: "#c62f25",
};

export const dynamic = "force-dynamic";

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Locale is resolved by the next-intl middleware. For routes outside the
  // [locale] segment (e.g. /portal, /internal, /api error pages) it falls
  // back to the default locale.
  const locale = await getLocale();
  // Pass messages explicitly so client components below can call
  // useTranslations(). Without this, client components only see translations
  // they read at module import time — which breaks once we start using
  // useTranslations() in PR 2.
  const messages = await getMessages();
  const tCommon = await getTranslations("common");

  let userEmail: string | null = null;
  let admin = false;

  try {
    const supabase = await createSupabaseServerClient();
    const { data } = await supabase.auth.getUser();
    userEmail = data?.user?.email ?? null;
    admin = await isAdminUser({
      userId: data?.user?.id ?? null,
      email: data?.user?.email ?? null,
    });
  } catch {
    userEmail = null;
    admin = false;
  }

  const startProjectHref = "/build/intro";
  const portalHref = userEmail
    ? "/portal"
    : `/login?next=${encodeURIComponent("/portal")}`;

  // SEO note: the Organization / WebSite / Person @graph used to live here
  // as an inline <script>. It moved into app/[locale]/layout.tsx so that
  // it can reference @id'd nodes that per-page Service / Article schemas
  // link back to (see lib/seo/structuredData.ts). Non-locale routes like
  // /portal and /internal are auth-gated and robots-disallowed, so they
  // don't need the Organization graph.

  return (
    <html lang={locale} className={fontVars} data-scroll-behavior="smooth">
      <body>
        <a href="#main-content" className="skipLink">
          {tCommon("skipToMain")}
        </a>

        <NextIntlClientProvider locale={locale} messages={messages}>
          <div className="siteShell">
            <TopNav
              admin={admin}
              portalHref={portalHref}
              startProjectHref={startProjectHref}
              userEmail={userEmail}
              locale={locale}
              availableLocales={routing.locales as unknown as string[]}
            />

            <main id="main-content" className="mainContent" tabIndex={-1}>
              {children}
            </main>

            <SiteFooter />
          </div>
          <CookieConsentBanner />
        </NextIntlClientProvider>
        <Analytics />
      </body>
    </html>
  );
}
