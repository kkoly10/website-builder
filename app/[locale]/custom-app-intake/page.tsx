import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import CustomAppIntakeClient from "./CustomAppIntakeClient";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "customAppIntake" });
  return {
    title: t("metaTitle"),
    description: t("metaDescription"),
    openGraph: { title: t("metaTitle"), description: t("metaDescription") },
    twitter: { title: t("metaTitle"), description: t("metaDescription") },
    robots: { index: false, follow: false, googleBot: { index: false, follow: false } },
  };
}

export default async function CustomAppIntakePage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ intent?: string | string[] }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <CustomAppIntakeClient isSaas={(await searchParams).intent === "saas"} />;
}
