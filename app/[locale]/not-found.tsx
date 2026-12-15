import CustomerHeading from "@/components/site/CustomerHeading";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("notFound");
  return {
    title: t("metaTitle"),
    robots: { index: false, follow: false, googleBot: { index: false, follow: false } },
  };
}

export default async function NotFound() {
  const t = await getTranslations("notFound");
  return (
    <div className="customerFrame customerFrameForm">
      <CustomerHeading title={t("h1")} description={t("body")} />
      <div className="customerActions">
        <Link href="/" className="btn btnPrimary">{t("backHome")}</Link>
        <Link href="/contact" className="customerActionLink">{t("contactUs")}</Link>
      </div>
    </div>
  );
}
