"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { readConsentCookie, writeConsentCookie } from "@/lib/consent";
import { Link } from "@/i18n/navigation";

// GDPR-compliant cookie banner. Renders only when no choice has been
// stored. Defaults to "no tracking" until the user opts in — analytics
// fires nothing pre-consent (see lib/analytics/client.ts). Accept and
// Decline are equally weighted (no dark-pattern "Reject" hidden behind
// extra clicks) per the EDPB's 2020 cookie-banner guidance.
export default function CookieConsentBanner() {
  const t = useTranslations("consent");
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    // Defer the mount check until after hydration so SSR + initial paint
    // don't trigger a layout shift when the banner appears.
    if (readConsentCookie() === null) {
      setVisible(true);
    }
  }, []);

  if (!visible) return null;

  const decide = (value: "accepted" | "declined") => {
    writeConsentCookie(value);
    setVisible(false);
    // Notify any analytics module that's listening so it can flush
    // queued events immediately rather than waiting for the next page.
    window.dispatchEvent(new CustomEvent("crecy:consent-changed", { detail: value }));
  };

  return (
    <div
      className="customerConsent"
      role="dialog"
      aria-modal="false"
      aria-labelledby="cc-title"
      aria-describedby="cc-body"
    >
      <p id="cc-title">
        {t("title")}
      </p>
      <p id="cc-body">
        {t("body")}{" "}
        <Link href="/privacy">{t("learnMore")}</Link>
      </p>
      <div className="customerConsentActions">
        <button type="button" className="btn btnGhost" onClick={() => decide("accepted")}>
          {t("accept")}
        </button>
        <button type="button" className="btn btnGhost" onClick={() => decide("declined")}>
          {t("decline")}
        </button>
      </div>
    </div>
  );
}
