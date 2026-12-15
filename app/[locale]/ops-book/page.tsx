import CustomerHeading from "@/components/site/CustomerHeading";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import OpsBookClient from "./OpsBookClient";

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
  const t = await getTranslations({ locale, namespace: "opsBook" });
  return {
    title: t("metaTitle"),
    description: t("metaDescription"),
    openGraph: { title: t("metaTitle"), description: t("metaDescription") },
    twitter: { title: t("metaTitle"), description: t("metaDescription") },
    robots: { index: false, follow: false, googleBot: { index: false, follow: false } },
  };
}

export default async function OpsBookPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<SearchParams> | SearchParams;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const sp = await Promise.resolve(searchParams);
  const opsIntakeId = pick(sp, "opsIntakeId").trim();

  if (!opsIntakeId) {
    return <MissingPanel />;
  }

  const { data: intake, error } = await supabaseAdmin
    .from("ops_intakes")
    .select(
      "id, company_name, contact_name, email, recommendation_tier, recommendation_price_range"
    )
    .eq("id", opsIntakeId)
    .maybeSingle();

  if (error || !intake) {
    return <LoadErrorPanel errorMessage={error?.message} />;
  }

  return <FoundPanel intake={intake} />;
}

function MissingPanel() {
  const t = useTranslations("opsBook");
  return (
    <BookingState title={t("missing.title")} description={t("missing.body")} />
  );
}

function LoadErrorPanel({ errorMessage }: { errorMessage?: string }) {
  const t = useTranslations("opsBook");
  return (
    <BookingState title={t("loadError.title")} description={t("loadError.body")}
      error={errorMessage ? `${t("loadError.errorPrefix")} ${errorMessage}` : undefined}
    />
  );
}

function BookingState({ title, description, error }: { title: string; description: string; error?: string }) {
  const t = useTranslations("opsBook.missing");
  return (
    <div className="customerFrame customerFrameForm">
      <CustomerHeading title={title} description={description} />
      {error && <p className="customerNotice" role="alert">{error}</p>}
      <div className="customerActions">
        <Link href="/systems" className="btn btnPrimary">{t("ctaStart")}</Link>
        <Link href="/" className="customerActionLink">{t("ctaHome")}</Link>
      </div>
    </div>
  );
}

type IntakeRow = {
  id: string;
  company_name: string | null;
  contact_name: string | null;
  email: string | null;
  recommendation_tier: string | null;
  recommendation_price_range: string | null;
};

function FoundPanel({ intake }: { intake: IntakeRow }) {
  return (
    <OpsBookClient
      intake={{
        id: intake.id,
        company_name: intake.company_name ?? "",
        contact_name: intake.contact_name ?? "",
        email: intake.email ?? "",
        recommendation_tier: intake.recommendation_tier,
        recommendation_price_range: intake.recommendation_price_range,
      }}
    />
  );
}
