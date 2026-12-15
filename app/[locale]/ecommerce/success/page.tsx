import CustomerHeading from "@/components/site/CustomerHeading";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import RawLink from "next/link";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "ecomSuccess" });
  return {
    title: t("metaTitle"),
    description: t("metaDescription"),
    // Post-conversion thank-you page — noindex. No SEO value, and an
    // indexable success page is a classic "thin content" / "Crawled -
    // not indexed" flag in Search Console. Matches /ops-thank-you and
    // /deposit/success.
    robots: { index: false, follow: false, googleBot: { index: false, follow: false } },
    openGraph: { title: t("metaTitle"), description: t("metaDescription") },
    twitter: { title: t("metaTitle"), description: t("metaDescription") },
  };
}

export default async function EcommerceSuccessPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ ecomIntakeId?: string; callRequestId?: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const sp = await searchParams;

  return <EcommerceSuccessContent ecomIntakeId={sp.ecomIntakeId} callRequestId={sp.callRequestId} />;
}

function EcommerceSuccessContent({
  ecomIntakeId,
  callRequestId,
}: {
  ecomIntakeId?: string;
  callRequestId?: string;
}) {
  const t = useTranslations("ecomSuccess");

  return (
    <div className="customerFrame customerFrameForm">
      <CustomerHeading title={t("title")} description={t("bodyPrefix")} />
      <p className="customerIntro">{t("whatNext")}</p>
      <dl className="customerDetails">
        <div><dt>{t("intakeIdLabel")}</dt><dd>{ecomIntakeId?.slice(0, 8) || t("emptyId")}</dd></div>
        <div><dt>{t("callIdLabel")}</dt><dd>{callRequestId?.slice(0, 8) || t("emptyId")}</dd></div>
      </dl>
      <div className="customerActions">
        <RawLink href="/portal" className="btn btnPrimary">{t("ctaPortal")}</RawLink>
        <Link href="/pricing#ecommerce" className="customerActionLink">{t("ctaPricing")}</Link>
      </div>
    </div>
  );
}
