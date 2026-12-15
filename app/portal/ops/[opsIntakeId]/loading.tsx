import CustomerHeading from "@/components/site/CustomerHeading";
import { getTranslations } from "next-intl/server";

export default async function OpsPortalWorkspaceLoading() {
  const t = await getTranslations("portal.opsLoading");
  return (
    <div className="customerFrame customerFrameForm" role="status">
      <CustomerHeading title={t("title")} description={t("body")} />
    </div>
  );
}
