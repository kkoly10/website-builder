import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import ServicePage from "@/components/service-page/ServicePage";
import { getServicePageData } from "@/lib/service-pages";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "servicesMeta.customWebApps" });
  return {
    title: t("metaTitle"),
    description: t("metaDescription"),
    openGraph: { title: t("metaTitle"), description: t("metaDescription") },
    twitter: { title: t("metaTitle"), description: t("metaDescription") },
  };
}

export default async function CustomWebAppsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const data = getServicePageData(locale, "custom_web_apps");
  const project = await getTranslations({ locale, namespace: "home.workInView.projects.fleiko" });
  return (
    <ServicePage
      {...data}
      serviceSlug="custom-web-apps"
      heroImage={{
        src: "/work-in-view/fleiko-dispatch.jpg",
        width: 1440,
        height: 810,
        alt: project("imageAlt"),
        caption: project("visualLabel"),
      }}
    />
  );
}
