"use client";

import RawLink from "next/link";
import { hasLocale, useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import BrandLogo from "@/components/brand/BrandLogo";
import LocaleSwitcher from "@/components/site/LocaleSwitcher";
import { Link, usePathname } from "@/i18n/navigation";
import { explicitLocaleHref } from "@/i18n/paths";
import { routing } from "@/i18n/routing";

type TopNavProps = { admin: boolean; portalHref: string; userEmail: string | null };

const SERVICES = [
  ["/websites", "websites"],
  ["/saas", "saas"],
  ["/custom-web-apps", "customWebApps"],
  ["/client-portals", "clientPortals"],
  ["/systems", "systems"],
  ["/ai-integration", "aiIntegration"],
  ["/ecommerce", "ecommerce"],
  ["/website-rescue", "websiteRescue"],
] as const;

export default function TopNav({ admin, portalHref, userEmail }: TopNavProps) {
  const pathname = usePathname();
  const locale = useLocale();
  const t = useTranslations("nav");
  const common = useTranslations("common");
  const mobileMenu = useRef<HTMLDetailsElement>(null);
  const mobileTrigger = useRef<HTMLElement>(null);
  const servicesMenu = useRef<HTMLDivElement>(null);
  const servicesTrigger = useRef<HTMLButtonElement>(null);
  const [servicesOpen, setServicesOpen] = useState(false);
  const active = (href: string) => pathname === href || pathname.startsWith(`${href}/`);
  const homeHref = explicitLocaleHref(hasLocale(routing.locales, locale) ? locale : routing.defaultLocale);

  function closeMobileMenu() {
    mobileMenu.current?.removeAttribute("open");
  }

  useEffect(() => {
    setServicesOpen(false);
    closeMobileMenu();
  }, [pathname]);

  useEffect(() => {
    if (!servicesOpen) return;
    function closeOutside(event: PointerEvent) {
      if (!servicesMenu.current?.contains(event.target as Node)) setServicesOpen(false);
    }
    document.addEventListener("pointerdown", closeOutside);
    return () => document.removeEventListener("pointerdown", closeOutside);
  }, [servicesOpen]);

  function coreLink(href: string, label: string, mobile = false) {
    const selected = active(href);
    const className = mobile
      ? selected ? "mobileMenuLinkActive" : undefined
      : selected ? "topNavLink topNavLinkActive" : "topNavLink";

    return (
      <Link href={href} className={className} aria-current={selected ? "page" : undefined} onClick={mobile ? closeMobileMenu : undefined}>
        {label}
      </Link>
    );
  }

  function serviceLinks(mobile = false) {
    return SERVICES.map(([href, label]) => (
      <Link key={href} href={href}
        className={mobile ? undefined : "navServicesItem"}
        aria-current={active(href) ? "page" : undefined}
        onClick={mobile ? closeMobileMenu : () => setServicesOpen(false)}>
        {t(label)}
      </Link>
    ));
  }

  const accountAction = userEmail ? (
    <>
      <RawLink href={portalHref} className="btn btnPrimary">{common("openPortal")}</RawLink>
      {admin && <RawLink href="/internal/admin" className="navUtility">{t("admin")}</RawLink>}
      <form action="/auth/signout" method="post" className="navForm">
        <button type="submit" className="navUtility">{common("signOut")}</button>
      </form>
    </>
  ) : <Link href={portalHref} className="navUtility">{common("login")}</Link>;

  return (
    <header className="topNav">
      <div className="topNavInner">
        <BrandLogo href={homeHref} />

        <nav className="navDesktop navLinks" aria-label={t("primaryAria")}>
          {coreLink("/work", t("work"))}
          <div ref={servicesMenu} className="navServicesWrap" onKeyDown={(event) => {
            if (event.key !== "Escape" || !servicesOpen) return;
            setServicesOpen(false);
            servicesTrigger.current?.focus();
          }} onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) setServicesOpen(false);
          }}>
            <button type="button" ref={servicesTrigger}
              className={SERVICES.some(([href]) => active(href)) ? "topNavLink navServicesTrigger topNavLinkActive" : "topNavLink navServicesTrigger"}
              aria-expanded={servicesOpen} aria-controls="desktop-services"
              onClick={() => setServicesOpen((open) => !open)}>
              {t("services")} <span className="navServicesChevron" aria-hidden="true">▾</span>
            </button>
            <div id="desktop-services" className="navServicesPanel" hidden={!servicesOpen}>{serviceLinks()}</div>
          </div>
          {coreLink("/process", t("process"))}
          {coreLink("/about", t("about"))}
        </nav>

        <div className="navDesktop navDesktopCta">
          <LocaleSwitcher />
          {accountAction}
          {!userEmail && <Link href="/start" className="btn btnPrimary">{common("bookCall")}</Link>}
        </div>

        {!userEmail && <Link href="/start" className="mobileBookCall">{common("bookCall")}</Link>}

        <details className="mobileMenu" ref={mobileMenu} onKeyDown={(event) => {
          if (event.key !== "Escape" || event.defaultPrevented) return;
          closeMobileMenu();
          mobileTrigger.current?.focus();
        }}>
          <summary ref={mobileTrigger} className="mobileMenuSummary" aria-label={common("openMenu")}>
            <span /><span /><span />
          </summary>
          <div className="mobileMenuPanel">
            <nav className="mobileMenuLinks" aria-label={t("primaryAria")}>
              {coreLink("/work", t("work"), true)}
              <details className="mobileServices">
                <summary>{t("services")}</summary>
                {serviceLinks(true)}
              </details>
              {coreLink("/process", t("process"), true)}
              {coreLink("/about", t("about"), true)}
            </nav>
            <div className="mobileMenuUtility">
              <LocaleSwitcher />
              {accountAction}
            </div>
          </div>
        </details>
      </div>
    </header>
  );
}
