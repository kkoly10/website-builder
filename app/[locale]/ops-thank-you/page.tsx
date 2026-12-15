import CustomerHeading from "@/components/site/CustomerHeading";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import RawLink from "next/link";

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
  const t = await getTranslations({ locale, namespace: "opsThankYou" });
  return {
    title: t("metaTitle"),
    description: t("metaDescription"),
    openGraph: { title: t("metaTitle"), description: t("metaDescription") },
    twitter: { title: t("metaTitle"), description: t("metaDescription") },
    robots: { index: false, follow: false, googleBot: { index: false, follow: false } },
  };
}

export default async function OpsThankYouPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<SearchParams> | SearchParams;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const sp = await Promise.resolve(searchParams);
  const opsIntakeId = pick(sp, "opsIntakeId");
  const callRequestId = pick(sp, "callRequestId");

  return <OpsThankYouContent opsIntakeId={opsIntakeId} callRequestId={callRequestId} />;
}

function OpsThankYouContent({
  opsIntakeId,
  callRequestId,
}: {
  opsIntakeId: string;
  callRequestId: string;
}) {
  const t = useTranslations("opsThankYou");
  const customerNext = "/";

  return (
    <div className="customerFrame customerFrameForm">
      <CustomerHeading title={t("title")} description={t("body")} />
      {(opsIntakeId || callRequestId) && (
        <dl className="customerDetails">
          {opsIntakeId && <div><dt>{t("intakePillPrefix")}</dt><dd>{opsIntakeId.slice(0, 8)}…</dd></div>}
          {callRequestId && <div><dt>{t("callPillPrefix")}</dt><dd>{callRequestId.slice(0, 8)}…</dd></div>}
        </dl>
      )}
      <section className="customerSection">
        <h2 className="customerSectionTitle">{t("createAccountCardTitle")}</h2>
        <p className="customerIntro">{t("createAccountCardBody")}</p>
        <div className="customerActions">
          <Link href={`/signup?next=${encodeURIComponent(customerNext)}`} className="btn btnPrimary">{t("createAccountCta")}</Link>
          <Link href={`/login?next=${encodeURIComponent(customerNext)}`} className="customerActionLink">{t("signInCta")}</Link>
        </div>
      </section>
      <div className="customerActions">
        {opsIntakeId && <RawLink href={`/portal/ops/${encodeURIComponent(opsIntakeId)}`} className="customerActionLink">{t("openWorkspaceCta")}</RawLink>}
        <Link href="/systems" className="customerActionLink">{t("submitAnotherCta")}</Link>
      </div>
    </div>
  );
}
