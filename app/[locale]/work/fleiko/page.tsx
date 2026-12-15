import { useTranslations } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import type { Metadata } from "next";
import { Link } from "@/i18n/navigation";
import TrackLink from "@/components/site/TrackLink";
import CustomerHeading from "@/components/site/CustomerHeading";
import Image from "next/image";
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
  { signal: "Expired document", deduction: "−5 pts each (cap −20)" },
  { signal: "Overdue maintenance", deduction: "−5 pts each (cap −20)" },
  { signal: "Urgent open repair", deduction: "−10 pts each (cap −20)" },
  { signal: "Vehicle out of service", deduction: "−5 pts each (cap −15)" },
  { signal: "Failed inspection", deduction: "−5 pts each (cap −15)" },
  { signal: "Expired driver license", deduction: "−5 pts each (cap −10)" },
] as const;

const OUTCOME_KEYS = ["injection", "dataloss", "approval", "readonly", "thinking"] as const;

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
      <Image
        className={styles.proof}
        src="/work-in-view/fleiko-dashboard.png"
        alt={t("proofAlt")}
        width={1280}
        height={545}
        sizes="(max-width: 860px) 100vw, 832px"
      />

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
          {GUARDRAIL_KEYS.map((k) => (
            <article key={k} className={styles.guardrailCard}>
              <p className={styles.guardrailTitle}>{t(`guardrail${k}Title`)}</p>
              <p className={styles.guardrailBody}>{t(`guardrail${k}Body`)}</p>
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
          {SCORE_SIGNALS.map((s) => (
            <div key={s.signal} className={styles.scoreCard}>
              <p className={styles.scoreSignal}>{s.signal}</p>
              <p className={styles.scoreDeduction}>{s.deduction}</p>
            </div>
          ))}
        </div>
        <p className={`${styles.prose}`} style={{ marginTop: "1.2rem" }}>{t("s5Outro")}</p>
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
