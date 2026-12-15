import { useTranslations } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import type { Metadata } from "next";
import { Link } from "@/i18n/navigation";
import TrackLink from "@/components/site/TrackLink";
import CustomerHeading from "@/components/site/CustomerHeading";
import StructuredData from "@/components/seo/StructuredData";
import {
  articleNode,
  breadcrumbListNode,
  siteGraph,
} from "@/lib/seo/structuredData";
import styles from "../case-study.module.css";

const TECHDESK_PUBLISHED_AT = "2025-01-01";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "workTechdesk" });
  return {
    title: t("metaTitle"),
    description: t("metaDescription"),
    openGraph: { title: t("metaTitle"), description: t("metaDescription") },
    twitter: { title: t("metaTitle"), description: t("metaDescription") },
  };
}

const GATE_KEYS = ["1", "2", "3", "4", "5", "6"] as const;
const SENTINEL_KEYS = ["url", "sla", "volume"] as const;
const OUTCOME_KEYS = ["autoResolve", "ghost", "flywheel", "sentinel", "triage", "audit"] as const;

export default async function TechDeskPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const [tCommon, tNav, tCase] = await Promise.all([
    getTranslations({ locale, namespace: "common" }),
    getTranslations({ locale, namespace: "nav" }),
    getTranslations({ locale, namespace: "workTechdesk" }),
  ]);

  const localePrefix = locale === "en" ? "" : `/${locale}`;
  const caseUrl = `${localePrefix}/work/techdesk`;
  const graph = siteGraph([
    articleNode({
      url: caseUrl,
      headline: tCase("title"),
      description: tCase("metaDescription"),
      datePublished: TECHDESK_PUBLISHED_AT,
      inLanguage: locale,
    }),
    breadcrumbListNode([
      { name: tCommon("home"), url: localePrefix || "/" },
      { name: tNav("work"), url: `${localePrefix}/work` },
      { name: tCase("title"), url: caseUrl },
    ]),
  ]);

  return (
    <>
      <StructuredData graph={graph} />
      <TechDeskContent />
    </>
  );
}

function TechDeskContent() {
  const t = useTranslations("workTechdesk");

  return (
    <div className="customerFrame customerFrameProse">
      <nav className="customerBreadcrumb">
        <Link href="/work">{t("back")}</Link>
      </nav>
      <CustomerHeading title={t("heading")} description={t("subtitle")}>
        <ul className={styles.facts}>
            <li>{t("chips.stack")}</li>
            <li>{t("chips.ai")}</li>
            <li>{t("chips.pattern")}</li>
            <li>{t("chips.safety")}</li>
        </ul>
      </CustomerHeading>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>{t("s1Title")}</h2>
        <p className={styles.prose}>{t("s1Body")}</p>
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>{t("s2Title")}</h2>
        <p className={styles.prose}>{t("s2Body")}</p>
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>{t("s3Title")}</h2>
        <p className={styles.prose}>{t("s3Intro")}</p>
        <div className={styles.guardrails}>
          {GATE_KEYS.map((k) => (
            <article key={k} className={styles.guardrailCard}>
              <p className={styles.guardrailTitle}>{t(`gate${k}Title`)}</p>
              <p className={styles.guardrailBody}>{t(`gate${k}Body`)}</p>
            </article>
          ))}
        </div>
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>{t("s4Title")}</h2>
        <p className={styles.prose}>{t("s4Body")}</p>
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>{t("s5Title")}</h2>
        <p className={styles.prose}>{t("s5Intro")}</p>
        <div className={styles.sentinelGrid}>
          {SENTINEL_KEYS.map((k) => (
            <article key={k} className={styles.guardrailCard}>
              <p className={styles.guardrailNum}>{t(`sentinel.${k}.label`)}</p>
              <p className={styles.guardrailBody}>{t(`sentinel.${k}.body`)}</p>
            </article>
          ))}
        </div>
        <p className={styles.prose} style={{ marginTop: "1.2rem" }}>{t("s5Outro")}</p>
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>{t("s6Title")}</h2>
        <ul className={styles.outcomeList}>
          {OUTCOME_KEYS.map((k) => (
            <li key={k}>{t(`outcome.${k}`)}</li>
          ))}
        </ul>
        <blockquote className={styles.callout}>{t("callout")}</blockquote>
      </section>

      <section className={styles.closing}>
        <h2 className={styles.closingTitle}>{t("closingTitle")}</h2>
          <p className={styles.closingBody}>{t("closingBody")}</p>
          <div className="customerActions">
            <TrackLink
              href="/contact?type=web_app"
              event="cta_techdesk_case_study_contact"
              className="btn btnPrimary"
            >
              {t("closingCta")}
            </TrackLink>
            <TrackLink
              href="/process"
              event="cta_techdesk_case_study_process"
              className="customerActionLink"
            >
              {t("closingCtaSecondary")}
            </TrackLink>
          </div>
      </section>
    </div>
  );
}
