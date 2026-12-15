import { useTranslations } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import type { Metadata } from "next";
import Image from "next/image";
import { Link } from "@/i18n/navigation";
import CustomerHeading from "@/components/site/CustomerHeading";
import { PUBLIC_WORK } from "@/lib/public-work";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "about" });
  return {
    title: t("metaTitle"),
    description: t("metaDescription"),
    openGraph: { title: t("metaTitle"), description: t("metaDescription") },
    twitter: { title: t("metaTitle"), description: t("metaDescription") },
  };
}

export default async function AboutPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <AboutContent />;
}

const CAPABILITIES = { websites: "/websites", saas: "/saas", ai: "/ai-integration", systems: "/systems" } as const;

function AboutContent() {
  const t = useTranslations("about");
  const tHome = useTranslations("home");
  const common = useTranslations("common");

  const proofItems = [
    { value: "4", label: t("proof.saas") },
    { value: "5+", label: t("proof.systems") },
    { value: "1", label: t("proof.practitioner") },
  ];

  return (
    <div className="customerFrame">
      <section className="customerAboutHero">
        <CustomerHeading title={t("heroTitle")} description={t("heroIntro")}>
          <div className="customerActions">
            <Link href="/start" className="btn btnPrimary">{common("bookCall")}</Link>
            <Link href="/work" className="customerActionLink">{t("evidenceCta")}</Link>
          </div>
        </CustomerHeading>
        <figure className="customerPortrait">
          <Image src="/about/komlan.jpg" alt={tHome("founder.name")} width={280} height={280} loading="eager" />
          <figcaption><strong>{tHome("founder.name")}</strong><span>{tHome("founder.role")}</span></figcaption>
        </figure>
      </section>
      <dl className="customerProof">
        {proofItems.map((item) => <div key={item.label}><dt>{item.label}</dt><dd>{item.value}</dd></div>)}
      </dl>
      <section className="customerSection">
        <h2 className="customerSectionTitle">{t("capabilitiesTitle")}</h2>
        <div className="customerList">
          {(Object.keys(CAPABILITIES) as Array<keyof typeof CAPABILITIES>).map((key) => (
            <Link key={key} href={CAPABILITIES[key]}>
              <h3>{t(`capabilities.${key}.title`)}</h3><p>{t(`capabilities.${key}.body`)}</p>
            </Link>
          ))}
        </div>
      </section>
      <section className="customerSection customerColumns">
        <div>
          <h2 className="customerSectionTitle">{t("evidenceTitle")}</h2>
          <p>{t("evidenceBody")}</p>
          <div className="customerActions">
            {PUBLIC_WORK.map(({ key }) => <Link key={key} href={`/work#${key}`} className="customerActionLink">{tHome(`workInView.projects.${key}.name`)}</Link>)}
          </div>
        </div>
        <div>
          <h2 className="customerSectionTitle">{t("founderTitle")}</h2>
          <p>{t("founderIntro")}</p><p>{tHome("founder.bio3")}</p>
          <a href={tHome("founder.linkedinHref")} target="_blank" rel="noopener noreferrer" className="customerActionLink">{tHome("founder.linkedin")}</a>
        </div>
      </section>
      <section className="customerSection customerDocument">
        <h2 className="customerSectionTitle">{t("wontTake.title")}</h2>
        <p>{t("wontTake.intro")}</p>
        <ul>{(["0", "1", "2", "3", "4"] as const).map((key) => <li key={key}>{t(`wontTake.${key}`)}</li>)}</ul>
        <h2 className="customerSectionTitle">{t("closingTitle")}</h2>
        <div className="customerActions">
          <Link href="/build/intro" className="btn btnPrimary">{common("sendBrief")}</Link>
          <Link href="/contact" className="customerActionLink">{t("ctaHighTicket")}</Link>
        </div>
      </section>
    </div>
  );
}
