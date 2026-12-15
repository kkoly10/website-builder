"use client";

import { Link, useRouter } from "@/i18n/navigation";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useMemo, useRef, useState } from "react";
import { trackEvent } from "@/lib/analytics/client";
import { useProtectLocaleDraft } from "@/i18n/draftGuard";
import styles from "../../intake.module.css";

// Use the canonical LeadProjectType so this picker stays in sync with the
// rest of the codebase. Adds "client_portal" to the picker — previously
// users couldn't reach the Client Portal intake from this screen even
// though /portal-intake exists.
import type { LeadProjectType } from "@/lib/workflows/types";
type ProjectType = LeadProjectType;

const PROJECT_TYPE_KEYS: ProjectType[] = [
  "website",
  "web_app",
  "ai_integration",
  "client_portal",
  "automation",
  "ecommerce",
  "rescue",
];

const PROJECT_TYPE_ROUTES: Record<Exclude<ProjectType, "website">, string> = {
  web_app: "/custom-app-intake",
  ai_integration: "/build/ai-intake",
  client_portal: "/portal-intake",
  automation: "/ops-intake",
  ecommerce: "/ecommerce/intake",
  rescue: "/rescue-intake",
};

type QuizGoal = "more-leads" | "bookings" | "sell-online" | "show-work";
type QuizTimeline = "fast" | "standard" | "flexible";
type QuizPages = "1" | "1-3" | "4-5" | "6-8" | "9+";
type QuizContent = "ready" | "some" | "not-ready";
type QuizBudget = "under-2k" | "2k-5k" | "5k-10k" | "10k-plus" | "not-sure";

type QuizState = {
  goal: QuizGoal;
  pages: QuizPages;
  timeline: QuizTimeline;
  contentReady: QuizContent;
  budget: QuizBudget;
};

const GOAL_KEYS: QuizGoal[] = ["more-leads", "bookings", "sell-online", "show-work"];
const PAGE_KEYS: QuizPages[] = ["1", "1-3", "4-5", "6-8", "9+"];
const TIMELINE_KEYS: QuizTimeline[] = ["fast", "standard", "flexible"];
const CONTENT_KEYS: QuizContent[] = ["ready", "some", "not-ready"];
const BUDGET_KEYS: QuizBudget[] = ["under-2k", "2k-5k", "5k-10k", "10k-plus", "not-sure"];

// Maps quiz goal to a recommendation key in the dictionary. The recommendation
// also drives the URL params handed to the full estimate flow, so the
// machine-facing "intent" / "websiteType" stay English regardless of locale.
type RecommendationKey = "ecommerce" | "booking" | "portfolio" | "leads";

const RECOMMENDATION_FROM_GOAL: Record<QuizGoal, {
  key: RecommendationKey;
  intent: string;
  websiteType: string;
}> = {
  "sell-online": { key: "ecommerce", intent: "Selling", websiteType: "Ecommerce" },
  "bookings": { key: "booking", intent: "Booking", websiteType: "Business" },
  "show-work": { key: "portfolio", intent: "Content", websiteType: "Portfolio" },
  "more-leads": { key: "leads", intent: "Leads", websiteType: "Business" },
};

// Maps a ?intent=X URL param (English machine value, case-insensitive) to a
// quiz goal so deep-links from the homepage cards preselect the right starting
// point inside the website quiz.
const INTENT_TO_GOAL: Record<string, QuizGoal> = {
  booking: "bookings",
  selling: "sell-online",
  leads: "more-leads",
  content: "show-work",
};

function isProjectType(value: string | null): value is ProjectType {
  return value !== null && (PROJECT_TYPE_KEYS as string[]).includes(value);
}

export default function BuildIntroClient() {
  const t = useTranslations("buildIntro");
  const common = useTranslations("common");
  const router = useRouter();
  const searchParams = useSearchParams();

  const urlProjectType = searchParams.get("projectType");
  const urlIntent = searchParams.get("intent");

  const initialProjectType: ProjectType | null = isProjectType(urlProjectType)
    ? urlProjectType
    : null;

  const initialGoal: QuizGoal = useMemo(() => {
    if (urlIntent) {
      const mapped = INTENT_TO_GOAL[urlIntent.toLowerCase()];
      if (mapped) return mapped;
    }
    return "more-leads";
  }, [urlIntent]);

  const [projectType, setProjectType] = useState<ProjectType | null>(initialProjectType);
  const quizHeadingRef = useRef<HTMLHeadingElement>(null);
  const [quiz, setQuiz] = useState<QuizState>({
    goal: initialGoal,
    pages: "1-3",
    timeline: "standard",
    contentReady: "some",
    budget: "not-sure",
  });

  useProtectLocaleDraft(quiz);

  // Non-website deeplink: the URL had ?projectType=web_app|automation|ecommerce|
  // rescue on initial load. Redirect immediately to the lane intake and skip
  // /build/intro in history so the back button doesn't return here.
  useEffect(() => {
    if (initialProjectType && initialProjectType !== "website") {
      trackEvent({
        event: "intake_router_selected",
        metadata: { projectType: initialProjectType, source: "deeplink" },
      });
      router.replace(
        PROJECT_TYPE_ROUTES[initialProjectType as Exclude<ProjectType, "website">],
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (projectType !== "website" || initialProjectType !== null) return;
    quizHeadingRef.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [projectType, initialProjectType]);

  const handleProjectTypeSelect = (type: ProjectType) => {
    trackEvent({
      event: "intake_router_selected",
      metadata: { projectType: type, source: "click" },
    });
    if (type === "website") {
      setProjectType("website");
    } else {
      router.push(PROJECT_TYPE_ROUTES[type]);
    }
  };

  const rec = useMemo(() => RECOMMENDATION_FROM_GOAL[quiz.goal], [quiz.goal]);

  const intakeHref = useMemo(() => {
    const contentMap: Record<QuizContent, string> = {
      ready: "Ready",
      some: "Some",
      "not-ready": "Not ready",
    };
    const params = new URLSearchParams({
      mode: "guided",
      intent: rec.intent,
      websiteType: rec.websiteType,
      pages: quiz.pages,
      timeline:
        quiz.timeline === "fast"
          ? "Under 14 days"
          : quiz.timeline === "standard"
            ? "2-3 weeks"
            : "4+ weeks",
      contentReady: contentMap[quiz.contentReady],
      budget: quiz.budget,
    });
    return `/build?${params.toString()}`;
  }, [quiz, rec]);

  // Non-website deep links briefly show the existing redirect notice.
  if (projectType !== null && projectType !== "website") {
    return (
      <div className={styles.page}>
        <h1 className={styles.title}>{t("redirecting")}</h1>
      </div>
    );
  }

  if (projectType === null) {
    return (
      <div className={styles.page}>
        <header className={styles.intro}>
          <h1 className={styles.title}>{t("routerTitle")}</h1>
          <p className={styles.lead}>{t("routerSubtitle")}</p>
        </header>

        <ul className={styles.choices} role="list">
          {PROJECT_TYPE_KEYS.map((type) => (
            <li key={type}>
              <button
                type="button"
                className={styles.choice}
                onClick={() => handleProjectTypeSelect(type)}
              >
                <span>
                  <span className={styles.choiceName}>{t(`projectTypes.${type}.label`)}</span>
                  <span className={styles.choiceDetail}>{t(`projectTypes.${type}.desc`)}</span>
                </span>
                <span aria-hidden="true">→</span>
              </button>
            </li>
          ))}
        </ul>
        <div className={styles.stepActions}>
          <Link href="/start" className="btn btnQuiet">{common("bookCall")}</Link>
          <p className={styles.note}>{t("unsurePrompt")}</p>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <header className={styles.intro}>
        <h1 className={styles.title} ref={quizHeadingRef} tabIndex={-1}>
          {t.rich("title", { em: (chunks) => <em>{chunks}</em> })}
        </h1>
        <p className={styles.lead}>{t("subtitle")}</p>
      </header>
      <div className={styles.quiz}>
        <section>
          <h2 className={styles.subheading}>{t("goalQuestion")}</h2>
          <div className={styles.choices}>
            {GOAL_KEYS.map((goal) => (
              <button
                key={goal}
                type="button"
                className={styles.choice}
                aria-pressed={quiz.goal === goal}
                onClick={() => setQuiz((current) => ({ ...current, goal }))}
              >
                <span>
                  <span className={styles.choiceName}>{t(`goals.${goal}.label`)}</span>
                  <span className={styles.choiceDetail}>{t(`goals.${goal}.desc`)}</span>
                </span>
                <span className={styles.choiceIndicator} aria-hidden="true" />
              </button>
            ))}
          </div>
        </section>

        <div className={styles.columns}>
          <section>
            <h2 className={styles.subheading}>{t("pagesQuestion")}</h2>
            <div className={styles.inlineOptions}>
              {PAGE_KEYS.map((pages) => (
                <button
                  key={pages}
                  type="button"
                  className={styles.inlineOption}
                  aria-pressed={quiz.pages === pages}
                  onClick={() => setQuiz((current) => ({ ...current, pages }))}
                >
                  {t(`pages.${pages}`)}
                </button>
              ))}
            </div>
          </section>

          <section>
            <h2 className={styles.subheading}>{t("timelineQuestion")}</h2>
            <div className={styles.choices}>
              {TIMELINE_KEYS.map((timeline) => (
                <button
                  key={timeline}
                  type="button"
                  className={styles.choice}
                  aria-pressed={quiz.timeline === timeline}
                  onClick={() => setQuiz((current) => ({ ...current, timeline }))}
                >
                  <span>
                    <span className={styles.choiceName}>{t(`timelines.${timeline}.label`)}</span>
                    <span className={styles.choiceDetail}>{t(`timelines.${timeline}.desc`)}</span>
                  </span>
                  <span className={styles.choiceIndicator} aria-hidden="true" />
                </button>
              ))}
            </div>
          </section>

          <section>
            <h2 className={styles.subheading}>{t("contentQuestion")}</h2>
            <div className={styles.choices}>
              {CONTENT_KEYS.map((contentReady) => (
                <button
                  key={contentReady}
                  type="button"
                  className={styles.choice}
                  aria-pressed={quiz.contentReady === contentReady}
                  onClick={() => setQuiz((current) => ({ ...current, contentReady }))}
                >
                  {t(`content.${contentReady}`)}
                  <span className={styles.choiceIndicator} aria-hidden="true" />
                </button>
              ))}
            </div>
          </section>

          <section>
            <h2 className={styles.subheading}>{t("budgetQuestion")}</h2>
            <div className={styles.choices}>
              {BUDGET_KEYS.map((budget) => (
                <button
                  key={budget}
                  type="button"
                  className={styles.choice}
                  aria-pressed={quiz.budget === budget}
                  onClick={() => setQuiz((current) => ({ ...current, budget }))}
                >
                  {t(`budgets.${budget}`)}
                  <span className={styles.choiceIndicator} aria-hidden="true" />
                </button>
              ))}
            </div>
          </section>
        </div>

        <section className={styles.summary}>
          <h2>{t("recommendationLabel")}</h2>
          <p><strong>{t(`recommendations.${rec.key}.headline`)}</strong></p>
          <p>{t(`recommendations.${rec.key}.desc`)}</p>
          {quiz.budget !== "not-sure" && (
            <p className={styles.note}>
              {t("budgetNotedPrefix")} <strong>{t(`budgets.${quiz.budget}`)}</strong>{" "}
              {t("budgetNotedSuffix")}
            </p>
          )}
        </section>

        <div className={styles.actions}>
          <Link
            href={intakeHref}
            className="btn btnPrimary"
            onClick={() => trackEvent({
              event: "cta_build_intro_continue",
              metadata: {
                goal: quiz.goal,
                pages: quiz.pages,
                timeline: quiz.timeline,
                contentReady: quiz.contentReady,
                budget: quiz.budget,
              },
            })}
          >
            {t("continueCta")}
          </Link>
          <Link href="/systems" className="btn btnQuiet">{t("altSystemsCta")}</Link>
          <Link href="/ecommerce/intake" className="btn btnQuiet">{t("altEcomCta")}</Link>
        </div>
      </div>
    </div>
  );
}
