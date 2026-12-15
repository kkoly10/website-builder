import { useTranslations } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import type { Metadata } from "next";
import { Link } from "@/i18n/navigation";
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
const NOTE_KEYS = ["websites", "ecommerce", "systems"] as const;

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

  const steps = STEP_KEYS.map((key) => ({
    key,
    title: t(`${key}.title`),
    body: t(`${key}.body`),
  }));

  const notes = NOTE_KEYS.map((key) => ({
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
          <p className={styles.intro}>{t("lead")}</p>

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

      <div className="container"><p className={styles.sectionNote}>{t("founderNote")}</p></div>

      <section className={styles.section}>
        <div className="container">
          <div className={styles.sectionHead}>
            <h2 className={styles.sectionTitle}>{t("byLaneTitle")}</h2>
          </div>

          <div className={styles.gridThree}>
            {notes.map((note) => (
              <article key={note.key} className={styles.processNote}>
                <h3>{note.title}</h3>
                <p>{note.body}</p>
              </article>
            ))}
          </div>

          <div className={styles.ctaRow}>
            <Link href="/build/intro?projectType=website" className="btn btnPrimary">
              {t("ctaPrimary")}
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
