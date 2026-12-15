import { useTranslations } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import type { Metadata } from "next";
import Image from "next/image";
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
          {PUBLIC_WORK.map((project) => (
            <article id={project.key} className={styles.project} key={project.key}>
              <h2>{projects(`${project.key}.name`)}</h2>
              <figure>
                <div className={styles.projectImage}>
                  <Image src={project.image} alt={projects(`${project.key}.imageAlt`)}
                    width={project.width} height={project.height} className={styles.screenshot}
                    sizes="(max-width: 700px) 90vw, (max-width: 1440px) 45vw, 650px" />
                </div>
                <figcaption className={styles.caption}>{projects(`${project.key}.visualLabel`)}</figcaption>
              </figure>
              <dl className={styles.workNarrative}>
                <div><dt>{t("problem")}</dt><dd>{t(`proof.${project.key}.problem`)}</dd></div>
                <div><dt>{t("shipped")}</dt><dd>{projects(`${project.key}.body`)}</dd></div>
                <div><dt>{t("inUse")}</dt><dd>{t(`proof.${project.key}.outcome`)}</dd></div>
              </dl>
              <div className={styles.workLinks}>
                <a href={project.href} target="_blank" rel="noopener noreferrer" className={styles.textLink}>
                  {projects("open")} <span aria-hidden="true">↗</span>
                </a>
                {"caseStudy" in project && <Link href={project.caseStudy} className={styles.textLink}>{t("ventures.fleiko.caseStudyLink")}</Link>}
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className={styles.closing}>
        <div className={`container ${styles.closingInner}`}>
          <h2 className={styles.sectionTitle}>{t("portfolioCtaTitle")}</h2>
          <div className={styles.workLinks}>
            <TrackLink href="/start" event="cta_work_closing_start" className="btn btnPrimary">{common("bookCall")}</TrackLink>
            <TrackLink href="/custom-app-intake" event="cta_work_closing_custom_app" className={styles.textLink}>{t("portfolioBrief")}</TrackLink>
          </div>
        </div>
      </section>
    </div>
  );
}
