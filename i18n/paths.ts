import { routing, type Locale } from "./routing";

const LOCALE_PREFIX = new RegExp(`^/(?:${routing.locales.join("|")})(?=/|$)`);

const UNLOCALIZED_ROUTES = [
  "/ai", "/api", "/auth", "/dashboard", "/editor", "/internal",
  "/pie-lab", "/portal", "/search", "/verify",
];

const UNLOCALIZED_FILES = ["/apple-icon", "/manifest.webmanifest", "/robots.txt", "/sitemap.xml"];

export function isLocaleAgnosticPath(pathname: string) {
  return UNLOCALIZED_FILES.includes(pathname) || UNLOCALIZED_ROUTES.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`),
  );
}

export function stripLocalePrefix(pathname: string) {
  return pathname.replace(LOCALE_PREFIX, "") || "/";
}

export function explicitLocaleHref(locale: Locale, pathname = "/") {
  return `/${locale}${pathname === "/" ? "" : pathname}`;
}
