import { useTranslations } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import type { Metadata } from "next";
import { Link } from "@/i18n/navigation";
import CustomerHeading from "@/components/site/CustomerHeading";
import StructuredData from "@/components/seo/StructuredData";
import { faqPageNode, siteGraph } from "@/lib/seo/structuredData";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "faq" });
  return {
    title: t("metaTitle"),
    description: t("metaDescription"),
    openGraph: { title: t("metaTitle"), description: t("metaDescription") },
    twitter: { title: t("metaTitle"), description: t("metaDescription") },
  };
}

const FAQ_KEYS = [
  "estimate",
  "scope",
  "ownership",
  "portal",
  "ongoing",
  "fit",
] as const;

export default async function FaqPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  // Build the FAQPage @graph from the same i18n keys the JSX renders below,
  // so Google's "questions must match visible page copy" requirement holds
  // automatically. The locale slug in the URL keeps EN/FR/ES variants
  // separately indexable as rich results.
  const t = await getTranslations({ locale, namespace: "faq" });
  const faqGraph = siteGraph([
    faqPageNode(
      FAQ_KEYS.map((key) => ({
        question: t(`items.${key}.q`),
        answer: t(`items.${key}.a`),
      })),
      `/${locale}/faq`,
    ),
  ]);

  return (
    <>
      <StructuredData graph={faqGraph} />
      <FaqContent />
    </>
  );
}

function FaqContent() {
  const t = useTranslations("faq");

  return (
    <div className="customerFrame customerFrameProse">
      <CustomerHeading title={t("title")} description={t("intro")} />
      <section aria-label={t("sectionTitle")}>
        <div className="customerQuestions">
          {FAQ_KEYS.map((key) => (
            <details key={key}>
              <summary>{t(`items.${key}.q`)}</summary>
              <p>{t(`items.${key}.a`)}</p>
            </details>
          ))}
        </div>
        <div className="customerActions">
          <Link href="/contact" className="btn btnPrimary">{t("ctaPrimary")}</Link>
          <Link href="/websites" className="customerActionLink">{t("ctaSecondary")}</Link>
        </div>
      </section>
    </div>
  );
}
