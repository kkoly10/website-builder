"use client";

import type { MouseEvent } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { hasLocale, useLocale, useTranslations } from "next-intl";
import { explicitLocaleHref, isLocaleAgnosticPath, stripLocalePrefix } from "@/i18n/paths";
import { routing, type Locale } from "@/i18n/routing";
import { hasUnfinishedLocaleDraft } from "@/i18n/draftGuard";
import { isEnglishOnlyPath } from "@/lib/seo/englishOnlyPaths";

const LANGUAGE_NAMES: Record<Locale, string> = {
  en: "English",
  fr: "Français",
  es: "Español",
};

export default function LocaleSwitcher({ footer = false }: { footer?: boolean }) {
  const locale = useLocale();
  const t = useTranslations("nav");
  const pathname = stripLocalePrefix(usePathname() || "/");
  const searchParams = useSearchParams();
  const englishOnly = isEnglishOnlyPath(pathname);
  const alternativeHome = englishOnly || isLocaleAgnosticPath(pathname);

  function openLanguage(next: Locale) {
    if (hasUnfinishedLocaleDraft() && !window.confirm(t("discardDraft"))) return;

    const current = window.location;
    const href = alternativeHome
      ? explicitLocaleHref(next)
      : explicitLocaleHref(next, stripLocalePrefix(current.pathname)) + current.search + current.hash;

    // The root document owns both the translation provider and <html lang>.
    window.location.assign(href);
  }

  function followLanguage(event: MouseEvent<HTMLAnchorElement>, next: Locale) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (next !== locale || alternativeHome) openLanguage(next);
  }

  if (!footer && !alternativeHome) {
    return (
      <label className="localeSwitcher">
        <span className="localeSwitcherLabel" aria-hidden="true">{locale.toUpperCase()}</span>
        <select
          aria-label={t("language")}
          className="localeSwitcherSelect"
          value={locale}
          onChange={(event) => {
            const next = event.target.value;
            if (next !== locale && hasLocale(routing.locales, next)) openLanguage(next);
          }}
        >
          {routing.locales.map((code) => <option key={code} value={code}>{LANGUAGE_NAMES[code]}</option>)}
        </select>
      </label>
    );
  }

  const search = searchParams?.toString();
  const links = routing.locales.map((code) => (
    <a
      key={code}
      href={explicitLocaleHref(code, alternativeHome ? "/" : pathname) + (!alternativeHome && search ? `?${search}` : "")}
      hrefLang={code}
      aria-current={!alternativeHome && code === locale ? "page" : undefined}
      onClick={(event) => followLanguage(event, code)}
    >
      {alternativeHome ? t(`languageHome.${code}`) : <span lang={code}>{LANGUAGE_NAMES[code]}</span>}
    </a>
  ));
  const notice = alternativeHome ? t(englishOnly ? "englishOnly" : "languageHomeNote") : null;

  return footer ? (
    <nav className="footerLanguages" aria-label={t("language")}>
      {notice && <p className="localeNotice">{notice}</p>}
      {links}
    </nav>
  ) : (
    <details className="localeHomeOptions">
      <summary className="localeSwitcher" aria-label={t("language")}>{locale.toUpperCase()}</summary>
      <div className="navServicesPanel">
        <p className="localeNotice">{notice}</p>
        {links}
      </div>
    </details>
  );
}
