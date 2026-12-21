import { useTranslations } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import type { Metadata } from "next";
import { Link } from "@/i18n/navigation";
import TrackLink from "@/components/site/TrackLink";
import CustomerHeading from "@/components/site/CustomerHeading";
import Image from "next/image";
import { FLEIKO_COPILOT } from "@/lib/public-work";
import StructuredData from "@/components/seo/StructuredData";
import {
  articleNode,
  breadcrumbListNode,
  siteGraph,
} from "@/lib/seo/structuredData";
import styles from "../case-study.module.css";

// Placeholder publication date for Article schema. Update if/when we have a
// real authored-on date per case study. Search engines need *a* date to
// surface Article rich results; the exact value matters less for ranking
// than its presence + dateModified showing the page isn't stale.
const FLEIKO_PUBLISHED_AT = "2025-01-01";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "workFleiko" });
  return {
    title: t("metaTitle"),
    description: t("metaDescription"),
    openGraph: { title: t("metaTitle"), description: t("metaDescription") },
    twitter: { title: t("metaTitle"), description: t("metaDescription") },
  };
}

const GUARDRAIL_KEYS = ["1", "2", "3", "4"] as const;

const SCORE_SIGNALS = [
  { signal: "document", points: 5, limit: 20 },
  { signal: "maintenance", points: 5, limit: 20 },
  { signal: "repair", points: 10, limit: 20 },
  { signal: "vehicle", points: 5, limit: 15 },
  { signal: "inspection", points: 5, limit: 15 },
  { signal: "license", points: 5, limit: 10 },
] as const;

const OUTCOME_KEYS = ["readonly", "approval", "dataloss"] as const;

export default async function FleikoPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const [tCommon, tNav, tCase] = await Promise.all([
    getTranslations({ locale, namespace: "common" }),
    getTranslations({ locale, namespace: "nav" }),
    getTranslations({ locale, namespace: "workFleiko" }),
  ]);

  // Locale-aware breadcrumb URLs so each language's SERPs link to its own
  // path (Google honors hreflang separately, but BreadcrumbList items
  // should point at the version actually being viewed).
  const localePrefix = locale === "en" ? "" : `/${locale}`;
  const caseUrl = `${localePrefix}/work/fleiko`;
  const graph = siteGraph([
    articleNode({
      url: caseUrl,
      headline: tCase("title"),
      description: tCase("metaDescription"),
      datePublished: FLEIKO_PUBLISHED_AT,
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
      <FleikoContent />
    </>
  );
}

function FleikoContent() {
  const t = useTranslations("workFleiko");
  const proof = useTranslations("work.proof.fleiko");

  return (
    <div className="customerFrame customerFrameProse">
      <nav className="customerBreadcrumb">
        <Link href="/work">{t("back")}</Link>
      </nav>
      <CustomerHeading title={t("heading")} description={t("subtitle")} />
      <div className={styles.copilot}>
        <section>
          <h2 className={styles.sectionTitle}>{t("s1Title")}</h2>
          <p className={styles.prose}>{t("s1Body")}</p>
        </section>
        <Image
          src={FLEIKO_COPILOT.image}
          alt={proof("insideAlt")}
          width={FLEIKO_COPILOT.width}
          height={FLEIKO_COPILOT.height}
          sizes="(max-width: 400px) 90vw, 340px"
        />
        <section>
          <h2 className={styles.sectionTitle}>{t("s6Title")}</h2>
          <ul className={styles.outcomeList}>
            {OUTCOME_KEYS.map((key) => <li key={key}>{t(`outcome.${key}`)}</li>)}
          </ul>
        </section>
      </div>

      <details className={styles.technical}>
        <summary>{t("technical")}</summary>
        <ul className={styles.facts}>
          <li>{t("chips.stack")}</li>
          <li>{t("chips.ai")}</li>
          <li>{t("chips.pattern")}</li>
          <li>{t("chips.safety")}</li>
        </ul>
        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>{t("s2Title")}</h2>
          <p className={styles.prose}>{t("s2Body")}</p>
        </section>
        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>{t("s3Title")}</h2>
          <p className={styles.prose}>{t("s3Intro")}</p>
          <div className={styles.guardrails}>
            {GUARDRAIL_KEYS.map((key) => (
              <article key={key} className={styles.guardrailCard}>
                <h3 className={styles.guardrailTitle}>{t(`guardrail${key}Title`)}</h3>
                <p className={styles.guardrailBody}>{t(`guardrail${key}Body`)}</p>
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
          <div className={styles.scoreGrid}>
            {SCORE_SIGNALS.map((item) => (
              <div key={item.signal} className={styles.scoreCard}>
                <p className={styles.scoreSignal}>{t(`signals.${item.signal}`)}</p>
                <p className={styles.scoreDeduction}>{t("deduction", item)}</p>
              </div>
            ))}
          </div>
          <p className={styles.prose}>{t("s5Outro")}</p>
        </section>
      </details>

      <section className={styles.closing}>
        <h2 className={styles.closingTitle}>{t("closingTitle")}</h2>
        <p className={styles.closingBody}>{t("closingBody")}</p>
        <div className="customerActions">
          <TrackLink
            href="/start?type=web_app"
            event="cta_fleiko_case_study_contact"
            className="btn btnPrimary"
          >
            {t("closingCta")}
          </TrackLink>
          <TrackLink
            href="/process"
            event="cta_fleiko_case_study_process"
            className="customerActionLink"
          >
            {t("closingCtaSecondary")}
          </TrackLink>
        </div>
      </section>
    </div>
  );
}
