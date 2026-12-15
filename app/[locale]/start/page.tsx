import type { Metadata } from "next";
import { useTranslations } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import StartClient from "./StartClient";
import styles from "../intake.module.css";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "start" });
  return {
    title: t("metaTitle"),
    description: t("metaDescription"),
    openGraph: { title: t("metaTitle"), description: t("metaDescription") },
    twitter: { title: t("metaTitle"), description: t("metaDescription") },
    robots: { index: false, follow: false, googleBot: { index: false, follow: false } },
  };
}

export default async function StartPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <StartContent />;
}

function StartContent() {
  const t = useTranslations("start");
  const common = useTranslations("common");

  return (
    <div className={styles.page}>
      <header className={styles.intro}>
        <h1 className={styles.title}>{t("heroTitle")}</h1>
        <p className={styles.lead}>{t("heroSub")}</p>
        <Link href="/build/intro" className="btn btnQuiet">{common("sendBrief")}</Link>
      </header>
      <StartClient />
    </div>
  );
}
