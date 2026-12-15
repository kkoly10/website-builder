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

const PROVEO_PUBLISHED_AT = "2025-01-01";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "workProveo" });
  return {
    title: t("metaTitle"),
    description: t("metaDescription"),
    openGraph: { title: t("metaTitle"), description: t("metaDescription") },
    twitter: { title: t("metaTitle"), description: t("metaDescription") },
  };
}

const BADGE_CHECK_KEYS = ["guided", "raw", "timestampMin", "timestampMax", "sha256"] as const;
const OUTCOME_KEYS = ["detection", "proofState", "provenance", "badges", "multimodel", "audit"] as const;

export default async function ProveoPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const [tCommon, tNav, tCase] = await Promise.all([
    getTranslations({ locale, namespace: "common" }),
    getTranslations({ locale, namespace: "nav" }),
    getTranslations({ locale, namespace: "workProveo" }),
  ]);

  const localePrefix = locale === "en" ? "" : `/${locale}`;
  const caseUrl = `${localePrefix}/work/proveo`;
  const graph = siteGraph([
    articleNode({
      url: caseUrl,
      headline: tCase("title"),
      description: tCase("metaDescription"),
      datePublished: PROVEO_PUBLISHED_AT,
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
      <ProveoContent />
    </>
  );
}

function ProveoContent() {
  const t = useTranslations("workProveo");

  return (
    <div className="customerFrame customerFrameProse">
      <nav className="customerBreadcrumb">
        <Link href="/work">{t("back")}</Link>
      </nav>
      <CustomerHeading title={t("heading")} description={t("subtitle")}>
        <ul className={styles.facts}>
            <li>{t("chips.stack")}</li>
            <li>{t("chips.vision")}</li>
            <li>{t("chips.trust")}</li>
            <li>{t("chips.multimodel")}</li>
        </ul>
      </CustomerHeading>
      <Image
        className={styles.proof}
        src="/work-in-view/proveo-demo.png"
        alt={t("proofAlt")}
        width={1280}
        height={900}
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
        <div className={styles.tierCards}>
          <article className={styles.guardrailCard}>
            <p className={styles.guardrailTitle}>{t("tier1Title")}</p>
            <p className={styles.guardrailBody}>{t("tier1Body")}</p>
          </article>
          <article className={styles.guardrailCard}>
            <p className={styles.guardrailTitle}>{t("tier2Title")}</p>
            <p className={styles.guardrailBody}>{t("tier2Body")}</p>
          </article>
          <article className={styles.guardrailCard}>
            <p className={styles.guardrailTitle}>{t("tier3Title")}</p>
            <p className={styles.guardrailBody}>{t("tier3Body")}</p>
          </article>
        </div>
        <p className={`${styles.prose}`} style={{ marginTop: "1.2rem" }}>{t("s3Outro")}</p>
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>{t("s4Title")}</h2>
        <p className={styles.prose}>{t("s4Body")}</p>
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>{t("s5Title")}</h2>
        <p className={styles.prose}>{t("s5Intro")}</p>
        <div className={styles.scoreGrid}>
          {BADGE_CHECK_KEYS.map((k) => (
            <div key={k} className={styles.scoreCard}>
              <p className={styles.scoreSignal}>{t(`check.${k}.label`)}</p>
              <p className={styles.scoreDeduction}>{t(`check.${k}.value`)}</p>
            </div>
          ))}
        </div>
        <p className={`${styles.prose}`} style={{ marginTop: "1.2rem" }}>{t("s5Outro")}</p>
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>{t("s6Title")}</h2>
        <p className={styles.prose}>{t("s6Body")}</p>
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>{t("s7Title")}</h2>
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
              event="cta_proveo_case_study_contact"
              className="btn btnPrimary"
            >
              {t("closingCta")}
            </TrackLink>
            <TrackLink
              href="/process"
              event="cta_proveo_case_study_process"
              className="customerActionLink"
            >
              {t("closingCtaSecondary")}
            </TrackLink>
          </div>
      </section>
    </div>
  );
}
