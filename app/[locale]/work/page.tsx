import { useTranslations } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import type { Metadata } from "next";
import ScreenPreview from "./ScreenPreview";
import DemoPlayer from "./DemoPlayer";
import { Link } from "@/i18n/navigation";
import TrackLink from "@/components/site/TrackLink";
import { PUBLIC_WORK } from "@/lib/public-work";
import styles from "../home.module.css";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "work" });
  const title = t("metaTitle");
  const description = t("metaDescription");
  return { title, description, openGraph: { title, description }, twitter: { title, description } };
}

export default async function WorkPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <WorkContent />;
}

function WorkContent() {
  const t = useTranslations("work");
  const projects = useTranslations("home.workInView.projects");
  const common = useTranslations("common");

  return (
    <div className={styles.page}>
      <section className={`container ${styles.section}`} aria-labelledby="work-title">
        <h1 id="work-title" className={styles.sectionTitle}>{t("portfolioTitle")}</h1>
        <p className={styles.heroLead}>{t("portfolioIntro")}</p>
        <div className={styles.projects}>
          {PUBLIC_WORK.map((project) => {
            const name = projects(`${project.key}.name`);
            const proof = `proof.${project.key}`;
            return (
              <article id={project.key} key={project.key} className={styles.project}>
                <header>
                  <h2>{name}</h2>
                  <p>{t(`${proof}.problem`)}</p>
                </header>
                <ScreenPreview
                  screens={[
                    { ...project.screen, alt: t(`${proof}.alt`), label: t(`${proof}.label`) },
                    ...("inside" in project ? [{
                      ...project.inside, alt: t(`${proof}.insideAlt`), label: t(`${proof}.insideLabel`),
                    }] : []),
                  ]}
                  name={name}
                  caption={t(`${proof}.caption`)}
                />
                <div className={styles.workNarrative}>
                  <p>{projects(`${project.key}.body`)}</p>
                  <details className={styles.walkthrough}>
                    <summary>{t(`${proof}.walkthrough`)}</summary>
                    <ol>
                      {(["first", "next", "last"] as const).map((step) => (
                        <li key={step}>{t(`${proof}.${step}`)}</li>
                      ))}
                    </ol>
                    {"example" in project && (
                      <a href={project.example} target="_blank" rel="noopener noreferrer" className={styles.textLink}>
                        {t(`${proof}.try`)} <span aria-hidden="true">↗</span>
                      </a>
                    )}
                  </details>
                  <div className={styles.workLinks}>
                    {"demos" in project && <DemoPlayer name={name} demos={project.demos} />}
                    <a href={project.href} target="_blank" rel="noopener noreferrer" className={styles.textLink}>
                      {projects("open", { name })} <span aria-hidden="true">↗</span>
                    </a>
                    {"caseStudy" in project && <Link href={project.caseStudy} className={styles.textLink}>{t("ventures.fleiko.caseStudyLink")}</Link>}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <section className={styles.closing}>
        <div className={`container ${styles.closingInner}`}>
          <h2 className={styles.sectionTitle}>{t("portfolioCtaTitle")}</h2>
          <div className={styles.workLinks}>
            <TrackLink href="/start?type=web_app" event="cta_work_closing_start" className="btn btnPrimary">{common("bookIntro")}</TrackLink>
            <TrackLink href="/custom-app-intake" event="cta_work_closing_custom_app" className={styles.textLink}>{t("portfolioBrief")}</TrackLink>
          </div>
        </div>
      </section>
    </div>
  );
}
