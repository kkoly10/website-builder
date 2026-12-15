import CustomerHeading from "@/components/site/CustomerHeading";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type SearchParams = Record<string, string | string[] | undefined>;

function pick(sp: SearchParams, key: string) {
  const v = sp?.[key];
  return Array.isArray(v) ? (v[0] ?? "") : (v ?? "");
}

export default async function DepositCancelPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const t = await getTranslations("depositCancel");
  const quoteId = pick(await searchParams, "quoteId").trim();

  return (
    <div className="customerFrame customerFrameForm">
      <CustomerHeading title={t("h1")} description={t("body")} />
      {quoteId && <p className="customerMeta">{t("quoteIdLabel")} <code>{quoteId}</code></p>}
      <div className="customerActions"><Link className="btn btnPrimary" href="/">{t("backHome")}</Link></div>
    </div>
  );
}
