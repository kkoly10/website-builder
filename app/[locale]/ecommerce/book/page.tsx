import CustomerHeading from "@/components/site/CustomerHeading";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import EcommerceBookClient from "./EcommerceBookClient";

export const dynamic = "force-dynamic";

type SearchParams = Record<string, string | string[] | undefined>;

function pick(sp: SearchParams, key: string) {
  const v = sp?.[key];
  return Array.isArray(v) ? (v[0] ?? "") : (v ?? "");
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "ecomBook" });
  return {
    title: t("metaTitle"),
    description: t("metaDescription"),
    // Funnel page (booking step) — noindex to match its siblings
    // (/ecommerce/intake, /book, /start, etc.). Keeps a thin
    // conversion page out of the index and out of GSC's
    // "Crawled - currently not indexed" bucket.
    robots: { index: false, follow: false, googleBot: { index: false, follow: false } },
    openGraph: { title: t("metaTitle"), description: t("metaDescription") },
    twitter: { title: t("metaTitle"), description: t("metaDescription") },
  };
}

export default async function EcommerceBookPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<SearchParams> | SearchParams;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const sp = await Promise.resolve(searchParams);
  const ecomIntakeId = pick(sp, "ecomIntakeId").trim();

  if (!ecomIntakeId) {
    return <MissingPanel />;
  }

  return <EcommerceBookClient ecomIntakeId={ecomIntakeId} />;
}

function MissingPanel() {
  const t = useTranslations("ecomBook.missing");

  return (
    <div className="customerFrame customerFrameForm">
      <CustomerHeading title={t("title")} description={t("body")} />
      <div className="customerActions">
        <Link href="/ecommerce/intake" className="btn btnPrimary">{t("ctaStart")}</Link>
        <Link href="/" className="customerActionLink">{t("ctaHome")}</Link>
      </div>
    </div>
  );
}
