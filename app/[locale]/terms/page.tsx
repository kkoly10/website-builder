import { useTranslations } from "next-intl";
import CustomerHeading from "@/components/site/CustomerHeading";
import { getTranslations, setRequestLocale } from "next-intl/server";
import type { Metadata } from "next";
import { Link } from "@/i18n/navigation";
import styles from "../marketing.module.css";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "terms" });
  return {
    title: t("metaTitle"),
    description: t("metaDescription"),
    openGraph: { title: t("metaTitle"), description: t("metaDescription") },
    twitter: { title: t("metaTitle"), description: t("metaDescription") },
  };
}

export default async function TermsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <TermsContent />;
}

function TermsContent() {
  const t = useTranslations("terms");

  return (
    <div className="customerFrame customerFrameProse">
      <CustomerHeading title={t("title")} description={t("intro")} meta={t("lastUpdated")} />
      <section className="customerDocument">
        <div>
          <div className={styles.prose}>
            <div className={styles.proseInner}>

              <section className={styles.proseSection}>
                <h2>{t("scopeHeading")}</h2>
                <p>{t("scopeBody")}</p>
              </section>

              <section className={styles.proseSection}>
                <h2>{t("paymentsHeading")}</h2>
                <ul>
                  <li>{t("payments1")}</li>
                  <li>{t("payments2")}</li>
                  <li>{t("payments3")}</li>
                  <li>{t("payments4")}</li>
                  <li>{t("payments5")}</li>
                </ul>
              </section>

              <section className={styles.proseSection}>
                <h2>{t("ownershipHeading")}</h2>
                <p>{t("ownershipBody")}</p>
              </section>

              <section className={styles.proseSection}>
                <h2>{t("indemnificationHeading")}</h2>
                <p>{t("indemnificationBody")}</p>
              </section>

              <section className={styles.proseSection}>
                <h2>{t("timelineHeading")}</h2>
                <ul>
                  <li>{t("timeline1")}</li>
                  <li>{t("timeline2")}</li>
                  <li>{t("timeline3")}</li>
                </ul>
              </section>

              <section className={styles.proseSection}>
                <h2>{t("revisionsHeading")}</h2>
                <p>{t("revisionsBody")}</p>
              </section>

              <section className={styles.proseSection}>
                <h2>{t("nonDisparHeading")}</h2>
                <p>{t("nonDisparBody")}</p>
              </section>

              <section className={styles.proseSection}>
                <h2>{t("chargebackHeading")}</h2>
                <ul>
                  <li>{t("chargeback1")}</li>
                  <li>{t("chargeback2")}</li>
                  <li>{t("chargeback3")}</li>
                </ul>
              </section>

              <section className={styles.proseSection}>
                <h2>{t("cancellationHeading")}</h2>
                <p>{t("cancellationBody")}</p>
              </section>

              <section className={styles.proseSection}>
                <h2>{t("rightToCureHeading")}</h2>
                <p>{t("rightToCureBody")}</p>
              </section>

              <section className={styles.proseSection}>
                <h2>{t("forceMajeureHeading")}</h2>
                <p>{t("forceMajeureBody")}</p>
              </section>

              <section className={styles.proseSection}>
                <h2>{t("liabilityHeading")}</h2>
                <p>{t("liabilityBody")}</p>
              </section>

              <section className={styles.proseSection}>
                <h2>{t("lawHeading")}</h2>
                <p>{t("lawBody")}</p>
              </section>

              <section className={styles.proseSection}>
                <h2>{t("entireAgreementHeading")}</h2>
                <p>{t("entireAgreementBody")}</p>
              </section>

              <section className={styles.proseSection}>
                <h2>{t("supportHeading")}</h2>
                <p>{t("supportBody")}</p>
              </section>

              <section className={styles.proseSection}>
                <h2>{t("questionsHeading")}</h2>
                <p>
                  {t("questionsBody1")}{" "}
                  <a href="mailto:hello@crecystudio.com">hello@crecystudio.com</a>{" "}
                  {t("questionsBody2")}{" "}
                  <Link href="/privacy">{t("questionsLink")}</Link>{" "}
                  {t("questionsBody3")}
                </p>
              </section>

            </div>
          </div>

        </div>
      </section>
    </div>
  );
}
