import { Link } from "@/i18n/navigation";
import RawLink from "next/link";
import type { ReactNode } from "react";
import CustomerHeading from "./CustomerHeading";

type Cta = {
  href: string;
  label: string;
  variant?: "primary";
  // Set true for destinations outside the [locale] segment (e.g. /portal,
  // mailto:, external URLs) so the i18n Link does not add a locale prefix
  // that would 404 on /fr or /es.
  raw?: boolean;
};

export default function SupportPageShell({
  title,
  description,
  children,
  ctas,
}: {
  title: string;
  description?: string;
  children: ReactNode;
  ctas?: Cta[];
}) {
  return (
    <div className="customerFrame">
      <CustomerHeading title={title} description={description} />

      {children}

      {ctas?.length ? (
        <div className="customerActions">
          {ctas.map((cta) => {
            const className = cta.variant === "primary" ? "btn btnPrimary" : "customerActionLink";
            // mailto:, tel:, http(s):, and explicitly raw destinations bypass
            // i18n routing — those targets don't live under [locale].
            const isExternalScheme =
              cta.href.startsWith("mailto:") ||
              cta.href.startsWith("tel:") ||
              cta.href.startsWith("http:") ||
              cta.href.startsWith("https:");

            if (cta.raw || isExternalScheme) {
              return (
                <RawLink
                  key={`${cta.href}-${cta.label}`}
                  href={cta.href}
                  className={className}
                >
                  {cta.label}
                </RawLink>
              );
            }
            return (
              <Link
                key={`${cta.href}-${cta.label}`}
                href={cta.href}
                className={className}
              >
                {cta.label}
              </Link>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
