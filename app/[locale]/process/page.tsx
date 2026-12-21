import { useTranslations } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import type { Metadata } from "next";
import { Link } from "@/i18n/navigation";
import Image from "next/image";
import ScrollReveal from "@/components/site/ScrollReveal";
import styles from "../marketing.module.css";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "process" });
  return {
    title: t("metaTitle"),
    description: t("metaDescription"),
    openGraph: { title: t("metaTitle"), description: t("metaDescription") },
    twitter: { title: t("metaTitle"), description: t("metaDescription") },
  };
}

const STEP_KEYS = ["step1", "step2", "step3", "step4"] as const;
const PROJECTS = [
  ["websites", "/build/intro?projectType=website"],
  ["apps", "/custom-app-intake"],
  ["ecommerce", "/ecommerce/intake"],
  ["systems", "/ops-intake"],
] as const;

export default async function ProcessPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <ProcessContent />;
}

function ProcessContent() {
  const t = useTranslations("process");
  const common = useTranslations("common");

  const steps = STEP_KEYS.map((key) => ({
    key,
    title: t(`${key}.title`),
    body: t(`${key}.body`),
  }));

  return (
    <div className={styles.page}>
      <ScrollReveal />

      <section className={`${styles.hero} heroFadeUp`}>
        <div className="container">
          <div className={styles.heroInner}>
            <h1 className={styles.title}>{t("title")}</h1>
            <p className={styles.intro}>{t("intro")}</p>
          </div>
        </div>
      </section>

      <section className={styles.section}>
        <div className="container">
          <ol className={styles.processSteps}>
            {steps.map((step) => (
              <li key={step.key}>
                <h2>{step.title}</h2>
                <p>{step.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className={`container ${styles.milestone}`}>
        <div>
          <h2 className={styles.sectionTitle}>{t("previewTitle")}</h2>
          <p className={styles.intro}>{t("previewBody")}</p>
          <Link href="/about" className="customerActionLink">{t("studioLink")}</Link>
        </div>
        <figure>
          <div className={styles.previewImage}>
            <Image src="/work-in-view/workspace-public.png" width={1280} height={730}
              alt={t("previewAlt")} sizes="(max-width: 800px) 100vw, 54vw" />
          </div>
          <figcaption>{t("previewCaption")}</figcaption>
        </figure>
      </section>

      <section className={styles.section}>
        <div className="container">
          <div className={styles.sectionHead}>
            <h2 className={styles.sectionTitle}>{t("byLaneTitle")}</h2>
          </div>

          <div className={styles.gridTwo}>
            {PROJECTS.map(([key, href]) => (
              <article key={key} className={styles.processNote}>
                <h3>{t(`${key}.title`)}</h3>
                <p>{t(`${key}.body`)}</p>
                <Link href={href} className="customerActionLink">{t(`${key}.action`)}</Link>
              </article>
            ))}
          </div>

          <div className={styles.ctaRow}>
            <Link href="/start" className="btn btnPrimary">
              {common("bookIntro")}
            </Link>
            <Link href="/pricing" className="btn btnQuiet">
              {t("ctaSecondary")}
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
