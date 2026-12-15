import { useTranslations } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import type { Metadata } from "next";
import Image from "next/image";
import { Link } from "@/i18n/navigation";
import TrackLink from "@/components/site/TrackLink";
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

const PROJECTS = [
  {
    key: "korent",
    href: "https://korent.app",
    image: "/work-in-view/korent-dashboard.jpg",
    width: 1440,
    height: 889,
  },
  {
    key: "couranr",
    href: "https://couranr.com",
    image: "/work-in-view/couranr-business.jpg",
    width: 1440,
    height: 1000,
  },
  {
    key: "couranrmarket",
    href: "https://couranrmarket.com",
    image: "/work-in-view/couranr-market.jpg",
    width: 1440,
    height: 1000,
  },
  {
    key: "fleiko",
    href: "https://fleiko.com",
    image: "/work-in-view/fleiko-dispatch.jpg",
    width: 1440,
    height: 810,
  },
] as const;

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
  const featured = PROJECTS[0];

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
                href="/build/intro"
                event="cta_home_work_in_view_start"
                className="btn btnPrimary"
              >
                {t("workInView.hero.projectCta")}
              </TrackLink>
              <a className={styles.textLink} href="#work">
                {t("workInView.hero.workCta")} <span aria-hidden="true">↓</span>
              </a>
            </div>
          </div>

          <figure className={styles.heroPreview}>
            <Image
              src={featured.image}
              alt={t(`workInView.projects.${featured.key}.imageAlt`)}
              width={featured.width}
              height={featured.height}
              sizes="(max-width: 800px) 92vw, (max-width: 1440px) 46vw, 650px"
              loading="eager"
              className={styles.screenshot}
            />
            <figcaption>
              <strong>{t(`workInView.projects.${featured.key}.short`)}</strong>
              <span>{t(`workInView.projects.${featured.key}.visualLabel`)}</span>
            </figcaption>
          </figure>
        </div>
      </section>

      <section id="work" className={`container ${styles.section}`}>
        <div className={styles.sectionIntro}>
          <h2 className={styles.sectionTitle}>{t("workInView.work.title")}</h2>
          <p>{t("workInView.work.body")}</p>
          <p className={styles.caption}>{t("workInView.work.disclosure")}</p>
        </div>
        <div className={styles.projects}>
          {PROJECTS.map((project) => (
            <article key={project.key} id={project.key} className={styles.project}>
              <figure>
                <div className={styles.projectImage}>
                  <Image
                    src={project.image}
                    alt={t(`workInView.projects.${project.key}.imageAlt`)}
                    width={project.width}
                    height={project.height}
                    sizes="(max-width: 700px) 92vw, (max-width: 1440px) 45vw, 650px"
                    className={styles.screenshot}
                  />
                </div>
                <figcaption className={styles.caption}>
                  {t(`workInView.projects.${project.key}.visualLabel`)}
                </figcaption>
              </figure>
              <h3>{t(`workInView.projects.${project.key}.name`)}</h3>
              <p>{t(`workInView.projects.${project.key}.body`)}</p>
              <a
                href={project.href}
                target="_blank"
                rel="noopener noreferrer"
                className={styles.textLink}
              >
                {t("workInView.projects.open")} <span aria-hidden="true">↗</span>
              </a>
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
                {t("workInView.capabilities." + item.key + ".title")}
              </span>
              <span>
                {t("workInView.capabilities." + item.key + ".body")}
              </span>
              <span className={styles.caption}>
                {t("workInView.capabilities." + item.key + ".proof")}
              </span>
            </TrackLink>
          ))}
        </div>
      </section>

      <section className={`container ${styles.section} ${styles.workspace}`}>
        <div className={styles.workspaceCopy}>
          <h2 className={styles.sectionTitle}>{t("workInView.workspace.title")}</h2>
          <p>{t("workInView.workspace.body")}</p>
          <TrackLink
            href="/process"
            event="cta_home_work_in_view_workspace"
            className={styles.textLink}
          >
            {t("workInView.workspace.cta")} <span aria-hidden>↗</span>
          </TrackLink>
        </div>
        <figure>
          <Image
            src="/work-in-view/workspace-public.png"
            alt={t("workInView.workspace.imageAlt")}
            width={1280}
            height={730}
            sizes="(max-width: 800px) 92vw, 52vw"
            className={styles.screenshot}
          />
          <figcaption className={styles.caption}>{t("workInView.workspace.visualLabel")}</figcaption>
        </figure>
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

      <section className={`container ${styles.section}`}>
        <div className={styles.sectionIntro}>
          <h2 className={styles.sectionTitle}>{t("workInView.studio.title")}</h2>
          <p>{t("workInView.studio.body")}</p>
          <Link href="/about" className={styles.textLink}>
            {t("workInView.studio.cta")} <span aria-hidden>↗</span>
          </Link>
        </div>
      </section>

      <section className={styles.closing}>
        <div className={`container ${styles.closingInner}`}>
          <h2 className={styles.sectionTitle}>{t("workInView.closing.title")}</h2>
          <TrackLink
            href="/build/intro"
            event="cta_home_work_in_view_closing"
            className="btn btnPrimary"
          >
            {t("workInView.closing.cta")}
          </TrackLink>
        </div>
      </section>
    </div>
  );
}
