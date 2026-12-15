import CustomerHeading from "@/components/site/CustomerHeading";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";

export const dynamic = "force-dynamic";

type SearchParams = Record<string, string | string[] | undefined>;

function pick(sp: SearchParams, key: string) {
  const v = sp?.[key];
  return Array.isArray(v) ? (v[0] ?? "") : (v ?? "");
}

export default async function OpsPortalEntryPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams> | SearchParams;
}) {
  const sp = await Promise.resolve(searchParams);
  const opsIntakeId = pick(sp, "opsIntakeId").trim();

  if (opsIntakeId) {
    redirect(`/portal/ops/${opsIntakeId}`);
  }

  const t = await getTranslations("portal.opsEntry");

  return (
    <div className="customerFrame customerFrameForm">
      <CustomerHeading title={t("title")} description={t("body")} />
      <div className="customerActions">
        <Link href="/portal" className="btn btnPrimary">{t("ctaBack")}</Link>
        <Link href="/ops-intake" className="customerActionLink">{t("ctaIntake")}</Link>
      </div>
    </div>
  );
}
