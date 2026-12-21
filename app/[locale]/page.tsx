import { useTranslations } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import type { Metadata } from "next";
import Image from "next/image";
import { Link } from "@/i18n/navigation";
import TrackLink from "@/components/site/TrackLink";
import { PUBLIC_WORK as PROJECTS } from "@/lib/public-work";
import styles from "./home.module.css";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "home" });
  return {
    title: t("metaTitle"),
    description: t("metaDescription"),
    openGraph: {
      title: t("metaTitle"),
      description: t("metaDescription"),
    },
    twitter: {
      title: t("metaTitle"),
      description: t("metaDescription"),
    },
  };
}

const CAPABILITIES = [
  { key: "websites", href: "/websites", event: "cta_home_capability_websites" },
  { key: "saas", href: "/saas", event: "cta_home_capability_saas" },
  { key: "ai", href: "/ai-integration", event: "cta_home_capability_ai" },
  { key: "systems", href: "/custom-web-apps", event: "cta_home_capability_systems" },
] as const;

export default async function Home({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  return <HomeContent />;
}

function HomeContent() {
  const t = useTranslations("home");
  const common = useTranslations("common");
  const nav = useTranslations("nav");
  const [featured, ...otherProjects] = PROJECTS;
  const work = useTranslations("work");

  return (
    <div className={`workInViewHome ${styles.page}`}>
      <section className={styles.hero} aria-labelledby="studio-title">
        <div className={`container ${styles.heroGrid}`}>
          <div>
            <h1 className={styles.heroTitle} id="studio-title">
              {t("workInView.hero.title")}
            </h1>
            <p className={styles.heroLead}>{t("workInView.hero.body")}</p>
            <div className={styles.heroActions}>
              <TrackLink
                href="/start"
                event="cta_home_work_in_view_start"
                className="btn btnPrimary"
              >
                {common("bookIntro")}
              </TrackLink>
              <a className={styles.textLink} href="#work">
                {t("workInView.hero.workCta")} <span aria-hidden="true">↓</span>
              </a>
            </div>
          </div>

          <figure className={styles.heroPreview} id={featured.key}>
            <div className={styles.booking}>
              <div className={styles.bookingImage}>
                <Image src={featured.image} alt={t("workInView.hero.bookingAlt")}
                  width={featured.width} height={featured.height} sizes="(max-width: 800px) 180vw, 100vw"
                  loading="eager" className={styles.screenshot} />
              </div>
              <dl className={styles.bookingFacts}>
                {(["deposit", "documents", "route"] as const).map((key) => (
                  <div key={key}>
                    <dt>{t(`workInView.hero.${key}.label`)}</dt>
                    <dd>{t(`workInView.hero.${key}.value`)}</dd>
                  </div>
                ))}
              </dl>
            </div>
            <figcaption>
              <Link href="/work#korent" className={styles.textLink}>{t("workInView.hero.korentLink")}</Link>
              <span>{t("workInView.hero.sample")}</span>
            </figcaption>
          </figure>
        </div>
      </section>

      <section className={styles.workspace}>
        <div className={`container ${styles.workspaceInner}`}>
          <div className={styles.workspaceCopy}>
            <h2>{t("workInView.workspace.title")}</h2>
            <p>{t("workInView.workspace.body")}</p>
          </div>
          <TrackLink href="/process" event="cta_home_work_in_view_workspace" className={styles.textLink}>
            {t("workInView.workspace.cta")}
          </TrackLink>
        </div>
      </section>

      <section id="work" className={`container ${styles.section}`}>
        <div className={styles.sectionIntro}>
          <h2 className={styles.sectionTitle}>{t("workInView.work.title")}</h2>
          <p>{t("workInView.work.body")}</p>
        </div>
        <div className={styles.moreProjects}>
          {otherProjects.map((project) => (
            <article key={project.key} id={project.key} className={styles.project}>
              <figure>
                <div className={styles.projectImage}>
                  <Image
                    src={project.image}
                    alt={t(`workInView.projects.${project.key}.imageAlt`)}
                    width={project.width}
                    height={project.height}
                    sizes="(max-width: 800px) 92vw, 30vw"
                    className={styles.screenshot}
                  />
                </div>
              </figure>
              <h3>{t(`workInView.projects.${project.key}.name`)}</h3>
              <p>{work(`proof.${project.key}.outcome`)}</p>
              <TrackLink href={`/work#${project.key}`} event="cta_home_project" metadata={{ project: project.key }}
                className={styles.textLink}>
                {t("workInView.projects.explore", { name: t(`workInView.projects.${project.key}.name`) })}
              </TrackLink>
            </article>
          ))}
        </div>
      </section>

      <section id="capabilities" className={`container ${styles.section}`}>
        <h2 className={styles.sectionTitle}>{t("workInView.capabilities.title")}</h2>
        <div className={styles.capabilities}>
          {CAPABILITIES.map((item) => (
            <TrackLink
              key={item.key}
              href={item.href}
              event={item.event}
              className={styles.capability}
            >
              <span className={styles.capabilityTitle}>
                {item.key === "systems" ? nav("customWebApps") : t(`workInView.capabilities.${item.key}.title`)}
              </span>
              <span>
                {t("workInView.capabilities." + item.key + ".body")}
              </span>
            </TrackLink>
          ))}
        </div>
      </section>

      <section id="process" className={`container ${styles.section}`}>
        <h2 className={styles.sectionTitle}>{t("workInView.process.label")}</h2>
        <div className={styles.steps}>
          {(["define", "build", "ship"] as const).map((key) => (
            <article key={key} className={styles.step}>
              <h3>{t("workInView.process." + key + ".title")}</h3>
              <p>{t("workInView.process." + key + ".body")}</p>
            </article>
          ))}
        </div>
      </section>

      <section className={styles.closing}>
        <div className={`container ${styles.closingInner}`}>
          <h2 className={styles.sectionTitle}>{t("workInView.closing.title")}</h2>
          <div className={styles.heroActions}>
            <TrackLink href="/start" event="cta_home_work_in_view_closing" className="btn btnPrimary">
              {common("bookIntro")}
            </TrackLink>
            <Link href="/build/intro" className={styles.textLink}>{common("sendBrief")}</Link>
          </div>
        </div>
      </section>
    </div>
  );
}
