"use client";

import CustomerHeading from "@/components/site/CustomerHeading";
import { useTranslations } from "next-intl";

export default function PortalError({
  error: _error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const t = useTranslations("portal.error");

  return (
    <div className="customerFrame customerFrameForm">
      <CustomerHeading title={t("title")} description={t("body")} />
      <div className="customerActions">
        <button onClick={reset} className="btn btnPrimary">{t("retry")}</button>
        <a href="/portal" className="customerActionLink">{t("back")}</a>
      </div>
    </div>
  );
}
