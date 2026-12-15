"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "@/i18n/navigation";
import { useLocale, useTranslations } from "next-intl";
import { getEcommercePricing } from "@/lib/pricing";
import InquiryHeading from "@/components/site/InquiryHeading";

type EntryPath = "build" | "run" | "fix" | null;

// IMPORTANT: All literal values in these arrays are sent verbatim to
// /api/ecommerce/submit-intake and consumed by getEcommercePricing.
// Locale-specific labels render via t(`enums.{group}.{value}`) lookups.
type EcomFormState = {
  entryPath: EntryPath;
  businessName: string;
  contactName: string;
  email: string;
  phone: string;
  storeUrl: string;
  platform: string;
  salesChannels: string[];
  serviceTypes: string[];
  skuCount: string;
  monthlyOrders: string;
  peakOrders: string;
  storageType: string;
  budgetRange: string;
  timeline: string;
  notes: string;
  decisionMaker: string;
  contentSource: string;
  migrationScope: string[];
  compliance: string[];
  budgetFlexibility: string;
};

const STORAGE_KEY = "ecom-intake-draft-v2";

const CHANNELS = ["Shopify", "Amazon", "Etsy", "eBay", "WooCommerce", "Walmart", "Own website", "Other"];

const BUILD_SERVICES = [
  "Full store build (design + setup)",
  "Product page design",
  "Checkout flow optimization",
  "Payment gateway setup",
  "Shipping rate configuration",
  "Post-purchase email flow",
];

const RUN_SERVICES = [
  "Product listing management",
  "Order processing & fulfillment coordination",
  "Customer service & returns",
  "Inventory tracking",
  "marketplace-management",
  "Monthly performance reporting",
  "Promotional campaigns & pricing updates",
];

const FIX_SERVICES = [
  "Checkout abandonment audit",
  "Conversion rate optimization",
  "Shipping & fulfillment restructure",
  "Product page overhaul",
  "Post-purchase flow fix",
  "Payment & tax configuration",
];

const PLATFORMS = ["Shopify", "WooCommerce", "BigCommerce", "Squarespace", "Wix", "Amazon Seller Central", "Etsy", "Custom / other", "Don't have one yet"];

const DECISION_MAKER_OPTIONS = ["solo", "partner", "manager-owner", "finance-separate"] as const;
const CONTENT_SOURCE_OPTIONS = ["we-provide-all", "we-provide-most", "need-help", "not-sure"] as const;
const MIGRATION_OPTIONS = ["products-under-1k", "products-1k-10k", "products-10k-plus", "customers", "orders", "no-migration"] as const;
const ECOM_COMPLIANCE_OPTIONS = ["international", "age-restricted", "subscription", "b2b-wholesale", "complex-tax", "none"] as const;

const EMPTY_FORM: EcomFormState = {
  entryPath: null,
  businessName: "", contactName: "", email: "", phone: "",
  storeUrl: "", platform: "", salesChannels: [], serviceTypes: [],
  skuCount: "", monthlyOrders: "", peakOrders: "",
  storageType: "Shelf", budgetRange: "", timeline: "", notes: "",
  decisionMaker: "", contentSource: "", migrationScope: [], compliance: [], budgetFlexibility: "",
};

const PATH_KEYS: Exclude<EntryPath, null>[] = ["build", "run", "fix"];

export default function EcommerceIntakeClient() {
  const router = useRouter();
  const locale = useLocale();
  const t = useTranslations("ecomIntake");
  const tPath = useTranslations("ecomIntake.paths");
  const tEnumChannels = useTranslations("ecomIntake.enums.channels");
  const tEnumPlatforms = useTranslations("ecomIntake.enums.platforms");
  const tEnumBuild = useTranslations("ecomIntake.enums.buildServices");
  const tEnumRun = useTranslations("ecomIntake.enums.runServices");
  const tEnumFix = useTranslations("ecomIntake.enums.fixServices");
  const tRow = useTranslations("ecomIntake.review.rows");

  const [step, setStep] = useState(0);
  const [form, setForm] = useState<EcomFormState>(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        setForm({ ...EMPTY_FORM, ...parsed });
        if (parsed.entryPath) setStep(1);
      }
    } catch {}
  }, []);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(form));
  }, [form]);

  const emailValid = useMemo(() => /^\S+@\S+\.\S+$/.test(form.email), [form.email]);

  const serviceConfig = useMemo(() => {
    if (form.entryPath === "build") return { options: BUILD_SERVICES, translator: tEnumBuild };
    if (form.entryPath === "run") return { options: RUN_SERVICES, translator: tEnumRun };
    if (form.entryPath === "fix") return { options: FIX_SERVICES, translator: tEnumFix };
    return { options: [] as string[], translator: null as ((k: string) => string) | null };
  }, [form.entryPath, tEnumBuild, tEnumRun, tEnumFix]);

  const recommendation = useMemo(
    () =>
      getEcommercePricing({
        entryPath: form.entryPath,
        businessName: form.businessName,
        platform: form.platform,
        salesChannels: form.salesChannels,
        serviceTypes: form.serviceTypes,
        skuCount: form.skuCount,
        monthlyOrders: form.monthlyOrders,
        peakOrders: form.peakOrders,
        budgetRange: form.budgetRange,
        timeline: form.timeline,
        storeUrl: form.storeUrl,
        notes: form.notes,
      }),
    [form]
  );

  function toggleList(field: "salesChannels" | "serviceTypes" | "migrationScope" | "compliance", value: string) {
    setForm((prev) => ({
      ...prev,
      [field]: prev[field].includes(value)
        ? prev[field].filter((v) => v !== value)
        : [...prev[field], value],
    }));
  }

  function selectPath(path: EntryPath) {
    setForm((prev) => ({ ...prev, entryPath: path, serviceTypes: [] }));
    setStep(1);
  }

  function next() { setStep((s) => Math.min(s + 1, totalSteps)); }
  function back() { setStep((s) => Math.max(s - 1, 0)); }

  const totalSteps = 4;

  async function submit() {
    if (!form.businessName.trim() || !form.contactName.trim() || !emailValid) {
      setError(t("validation.incomplete"));
      return;
    }
    setError("");
    setSubmitting(true);
    try {
      const payload = {
        entryPath: form.entryPath,
        businessName: form.businessName,
        contactName: form.contactName,
        email: form.email,
        phone: form.phone,
        storeUrl: form.storeUrl,
        platform: form.platform,
        salesChannels: form.salesChannels,
        serviceTypes: form.serviceTypes,
        skuCount: form.skuCount,
        monthlyOrders: form.monthlyOrders,
        peakOrders: form.peakOrders,
        storageType: form.storageType,
        budgetRange: form.budgetRange,
        timeline: form.timeline,
        notes: form.notes,
        readinessStage: form.entryPath === "build" ? "need website first"
          : form.entryPath === "fix" ? "already selling"
          : "already selling",
        recommendation,
        unitsInStock: "",
        productSize: "",
        fragile: "No",
        monthlyReturns: "",
        avgItemsPerOrder: "",
        decisionMaker: form.decisionMaker,
        contentSource: form.contentSource,
        migrationScope: form.migrationScope,
        compliance: form.compliance,
        budgetFlexibility: form.budgetFlexibility,
      };

      const res = await fetch("/api/ecommerce/submit-intake", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...payload, preferredLocale: locale }),
      });
      const data = await res.json();
      if (!res.ok || !data?.ok) throw new Error(data?.error || t("validation.submissionFailed"));
      localStorage.removeItem(STORAGE_KEY);
      // Reset before navigating: if router.push is interrupted the
      // customer would otherwise return to a stuck "Submitting..." button.
      setSubmitting(false);
      router.push(`/ecommerce/book?ecomIntakeId=${encodeURIComponent(data.ecomIntakeId)}`);
    } catch (err: any) {
      setError(err.message || t("validation.fallback"));
      setSubmitting(false);
    }
  }

  const reviewStep = step === 4;

  return (
    <div className="customerFrame customerFrameForm customerInquiry">
      <InquiryHeading
        title={step === 0
          ? t.rich("step0Title", { em: (chunks) => <em>{chunks}</em> })
          : form.entryPath ? tPath(`${form.entryPath}.label`) : t("fallbackHeadline")}
        description={step === 0 ? t("step0Subtitle") : undefined}
        step={step}
        total={totalSteps}
        counter={step > 0 ? t("stepCounter", { current: step, total: totalSteps }) : undefined}
      />
      <div>
        {step === 0 && (
          <div className="customerChoices">
            {PATH_KEYS.map((path) => (
              <button key={path} type="button" className="customerChoice" onClick={() => selectPath(path)}>
                <span>
                  <strong>{tPath(`${path}.label`)}</strong>
                  <small>{tPath(`${path}.description`)}</small>
                </span>
                <span aria-hidden="true">→</span>
              </button>
            ))}
          </div>
        )}

        {step === 1 && (
          <div className="portalPanel fadeUp">
            <div className="portalPanelHeader"><h2 className="portalPanelTitle">{t("step1.heading")}</h2></div>
            <div style={{ display: "grid", gap: 14 }}>
              <div className="grid2">
                <div><label htmlFor="intake-step1-businessLabel" className="fieldLabel">{t("step1.businessLabel")}</label><input id="intake-step1-businessLabel" className="input" value={form.businessName} onChange={(e) => setForm({ ...form, businessName: e.target.value })} placeholder={t("step1.businessPlaceholder")} /></div>
                <div><label htmlFor="intake-step1-contactLabel" className="fieldLabel">{t("step1.contactLabel")}</label><input id="intake-step1-contactLabel" className="input" value={form.contactName} onChange={(e) => setForm({ ...form, contactName: e.target.value })} placeholder={t("step1.contactPlaceholder")} /></div>
              </div>
              <div className="grid2">
                <div>
                  <label htmlFor="intake-step1-emailLabel" className="fieldLabel">{t("step1.emailLabel")}</label>
                  <input id="intake-step1-emailLabel" className="input" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder={t("step1.emailPlaceholder")} />
                  {form.email && <div style={{ fontSize: 11, marginTop: 4, color: emailValid ? "var(--success)" : "var(--accent)" }}>{emailValid ? t("step1.emailValid") : t("step1.emailInvalid")}</div>}
                </div>
                <div><label htmlFor="intake-step1-phoneLabel" className="fieldLabel">{t("step1.phoneLabel")}</label><input id="intake-step1-phoneLabel" className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder={t("step1.phonePlaceholder")} /></div>
              </div>
              <div>
                <div className="fieldLabel">{t("step1.decisionMakerLabel")}</div>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 8 }}>
                  {DECISION_MAKER_OPTIONS.map((opt) => {
                    const active = form.decisionMaker === opt;
                    return (
                      <button key={opt} type="button" onClick={() => setForm({ ...form, decisionMaker: opt })}
                        className="customerSelection" aria-pressed={active}>
                        {t(`enums.decisionMaker.${opt}`)}
                      </button>
                    );
                  })}
                </div>
              </div>
              {form.entryPath !== "build" && (
                <>
                  <div><label htmlFor="intake-step1-storeUrlLabel" className="fieldLabel">{t("step1.storeUrlLabel")}</label><input id="intake-step1-storeUrlLabel" className="input" value={form.storeUrl} onChange={(e) => setForm({ ...form, storeUrl: e.target.value })} placeholder={t("step1.storeUrlPlaceholder")} /></div>
                  <div>
                    <label htmlFor="intake-step1-platformLabel" className="fieldLabel">{t("step1.platformLabel")}</label>
                    <select id="intake-step1-platformLabel" className="select" value={form.platform} onChange={(e) => setForm({ ...form, platform: e.target.value })}>
                      <option value="">{t("step1.platformSelect")}</option>
                      {PLATFORMS.filter((p) => p !== "Don't have one yet").map((p) => <option key={p} value={p}>{tEnumPlatforms(p)}</option>)}
                    </select>
                  </div>
                </>
              )}
              {form.entryPath === "build" && (
                <div>
                  <label htmlFor="intake-step1-preferredPlatformLabel" className="fieldLabel">{t("step1.preferredPlatformLabel")}</label>
                  <select id="intake-step1-preferredPlatformLabel" className="select" value={form.platform} onChange={(e) => setForm({ ...form, platform: e.target.value })}>
                    <option value="">{t("step1.preferredPlatformNotSure")}</option>
                    {PLATFORMS.map((p) => <option key={p} value={p}>{tEnumPlatforms(p)}</option>)}
                  </select>
                </div>
              )}
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="portalPanel fadeUp">
            <div className="portalPanelHeader">
              <h2 className="portalPanelTitle">
                {form.entryPath === "build" ? t("step2.headingBuild") : form.entryPath === "run" ? t("step2.headingRun") : t("step2.headingFix")}
              </h2>
            </div>
            <div style={{ display: "grid", gap: 8 }}>
              {serviceConfig.options.map((svc) => {
                const checked = form.serviceTypes.includes(svc);
                const label = serviceConfig.translator ? serviceConfig.translator(svc) : svc;
                return <label key={svc} className="customerCheck"><input type="checkbox" checked={checked} onChange={() => toggleList("serviceTypes", svc)} /><span>{label}</span></label>;
              })}
            </div>
            <div style={{ marginTop: 16 }}>
              <div className="fieldLabel">{t("step2.channelsLabel")}</div>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 8 }}>
                {CHANNELS.map((ch) => {
                  const active = form.salesChannels.includes(ch);
                  return <button key={ch} type="button" onClick={() => toggleList("salesChannels", ch)} className="customerSelection" aria-pressed={active}>{tEnumChannels(ch)}</button>;
                })}
              </div>
            </div>
          </div>
        )}

        {step === 3 && form.entryPath === "build" && (
          <div className="portalPanel fadeUp">
            <div className="portalPanelHeader"><h2 className="portalPanelTitle">{t("step3Build.heading")}</h2></div>
            <div style={{ display: "grid", gap: 14 }}>
              <div><label htmlFor="intake-step3Build-skuLabel" className="fieldLabel">{t("step3Build.skuLabel")}</label><input id="intake-step3Build-skuLabel" className="input" value={form.skuCount} onChange={(e) => setForm({ ...form, skuCount: e.target.value })} placeholder={t("step3Build.skuPlaceholder")} /></div>
              <div>
                <div className="fieldLabel">{t("step3Build.contentSourceLabel")}</div>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 8 }}>
                  {CONTENT_SOURCE_OPTIONS.map((opt) => {
                    const active = form.contentSource === opt;
                    return (
                      <button key={opt} type="button" onClick={() => setForm({ ...form, contentSource: opt })}
                        className="customerSelection" aria-pressed={active}>
                        {t(`enums.contentSource.${opt}`)}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="grid2">
                <div><label htmlFor="intake-step3Build-budgetLabel" className="fieldLabel">{t("step3Build.budgetLabel")}</label><input id="intake-step3Build-budgetLabel" className="input" value={form.budgetRange} onChange={(e) => setForm({ ...form, budgetRange: e.target.value })} placeholder={t("step3Build.budgetPlaceholder")} /></div>
                <div><label htmlFor="intake-step3Build-timelineLabel" className="fieldLabel">{t("step3Build.timelineLabel")}</label><input id="intake-step3Build-timelineLabel" className="input" value={form.timeline} onChange={(e) => setForm({ ...form, timeline: e.target.value })} placeholder={t("step3Build.timelinePlaceholder")} /></div>
              </div>
              <div>
                <label htmlFor="intake-step3-budgetFlexibilityLabel" className="fieldLabel">{t("step3.budgetFlexibilityLabel")}</label>
                <input id="intake-step3-budgetFlexibilityLabel" className="input" value={form.budgetFlexibility} onChange={(e) => setForm({ ...form, budgetFlexibility: e.target.value })} placeholder={t("step3.budgetFlexibilityPlaceholder")} />
              </div>
              <div><label htmlFor="intake-step3Build-notesLabel" className="fieldLabel">{t("step3Build.notesLabel")}</label><textarea id="intake-step3Build-notesLabel" className="textarea" rows={3} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder={t("step3Build.notesPlaceholder")} /></div>
              <div>
                <div className="fieldLabel">{t("step3.complianceLabel")}</div>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 8 }}>
                  {ECOM_COMPLIANCE_OPTIONS.map((opt) => {
                    const active = form.compliance.includes(opt);
                    return (
                      <button key={opt} type="button" onClick={() => toggleList("compliance", opt)}
                        className="customerSelection" aria-pressed={active}>
                        {t(`enums.compliance.${opt}`)}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}

        {step === 3 && form.entryPath !== "build" && (
          <div className="portalPanel fadeUp">
            <div className="portalPanelHeader"><h2 className="portalPanelTitle">{t("step3Other.heading")}</h2></div>
            <div style={{ display: "grid", gap: 14 }}>
              <div className="grid2">
                <div><label htmlFor="intake-step3Other-monthlyOrdersLabel" className="fieldLabel">{t("step3Other.monthlyOrdersLabel")}</label><input id="intake-step3Other-monthlyOrdersLabel" className="input" value={form.monthlyOrders} onChange={(e) => setForm({ ...form, monthlyOrders: e.target.value })} placeholder={t("step3Other.monthlyOrdersPlaceholder")} /></div>
                <div><label htmlFor="intake-step3Other-peakLabel" className="fieldLabel">{t("step3Other.peakLabel")}</label><input id="intake-step3Other-peakLabel" className="input" value={form.peakOrders} onChange={(e) => setForm({ ...form, peakOrders: e.target.value })} placeholder={t("step3Other.peakPlaceholder")} /></div>
              </div>
              <div><label htmlFor="intake-step3Other-skuLabel" className="fieldLabel">{t("step3Other.skuLabel")}</label><input id="intake-step3Other-skuLabel" className="input" value={form.skuCount} onChange={(e) => setForm({ ...form, skuCount: e.target.value })} placeholder={t("step3Other.skuPlaceholder")} /></div>
              <div>
                <div className="fieldLabel">{t("step3Other.migrationLabel")}</div>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 8 }}>
                  {MIGRATION_OPTIONS.map((opt) => {
                    const active = form.migrationScope.includes(opt);
                    return (
                      <button key={opt} type="button" onClick={() => toggleList("migrationScope", opt)}
                        className="customerSelection" aria-pressed={active}>
                        {t(`enums.migration.${opt}`)}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="grid2">
                <div><label htmlFor="intake-step3Other-budgetLabel" className="fieldLabel">{t("step3Other.budgetLabel")}</label><input id="intake-step3Other-budgetLabel" className="input" value={form.budgetRange} onChange={(e) => setForm({ ...form, budgetRange: e.target.value })} placeholder={t("step3Other.budgetPlaceholder")} /></div>
                <div><label htmlFor="intake-step3Other-timelineLabel" className="fieldLabel">{t("step3Other.timelineLabel")}</label><input id="intake-step3Other-timelineLabel" className="input" value={form.timeline} onChange={(e) => setForm({ ...form, timeline: e.target.value })} placeholder={t("step3Other.timelinePlaceholder")} /></div>
              </div>
              <div>
                <label htmlFor="intake-step3-budgetFlexibilityLabel" className="fieldLabel">{t("step3.budgetFlexibilityLabel")}</label>
                <input id="intake-step3-budgetFlexibilityLabel" className="input" value={form.budgetFlexibility} onChange={(e) => setForm({ ...form, budgetFlexibility: e.target.value })} placeholder={t("step3.budgetFlexibilityPlaceholder")} />
              </div>
              <div><label htmlFor="intake-step3Other-notesLabel" className="fieldLabel">{t("step3Other.notesLabel")}</label><textarea id="intake-step3Other-notesLabel" className="textarea" rows={3} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder={t("step3Other.notesPlaceholder")} /></div>
              <div>
                <div className="fieldLabel">{t("step3.complianceLabel")}</div>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 8 }}>
                  {ECOM_COMPLIANCE_OPTIONS.map((opt) => {
                    const active = form.compliance.includes(opt);
                    return (
                      <button key={opt} type="button" onClick={() => toggleList("compliance", opt)}
                        className="customerSelection" aria-pressed={active}>
                        {t(`enums.compliance.${opt}`)}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}

        {reviewStep && (
          <div className="portalPanel fadeUp">
            <div className="portalPanelHeader"><h2 className="portalPanelTitle">{t("review.heading")}</h2></div>

            <div style={{ border: "1px solid color-mix(in srgb, var(--accent) 28%, var(--paper))", background: "var(--accent-bg)", borderRadius: 12, padding: 14, marginBottom: 16 }}>
              <div className="smallNote">{t("review.recommendedLane")}</div>
              <div style={{ marginTop: 8, color: "var(--ink)", fontWeight: 800, fontSize: 22 }}>{recommendation.tierLabel}</div>
              <div className="pDark" style={{ marginTop: 6 }}>{recommendation.displayRange}</div>
              <div className="smallNote" style={{ marginTop: 8 }}>{recommendation.summary}</div>
            </div>

            <div style={{ display: "grid", gap: 8 }}>
              <ReviewRow label={tRow("business")} value={form.businessName || tRow("empty")} />
              <ReviewRow label={tRow("contact")} value={`${form.contactName} · ${form.email}`} />
              {form.storeUrl && <ReviewRow label={tRow("storeUrl")} value={form.storeUrl} />}
              {form.platform && <ReviewRow label={tRow("platform")} value={tEnumPlatforms(form.platform)} />}
              {form.salesChannels.length > 0 && <ReviewRow label={tRow("channels")} value={form.salesChannels.map((c) => tEnumChannels(c)).join(", ")} />}
              {form.serviceTypes.length > 0 && serviceConfig.translator && <ReviewRow label={tRow("services")} value={form.serviceTypes.map((s) => serviceConfig.translator!(s)).join(", ")} />}
              {form.skuCount && <ReviewRow label={tRow("skus")} value={form.skuCount} />}
              {form.monthlyOrders && <ReviewRow label={tRow("monthlyOrders")} value={form.monthlyOrders} />}
              {form.budgetRange && <ReviewRow label={tRow("budget")} value={form.budgetRange} />}
              {form.timeline && <ReviewRow label={tRow("timeline")} value={form.timeline} />}
              {form.notes && <ReviewRow label={tRow("notes")} value={form.notes} />}
            </div>

            {recommendation.complexityFlags.length > 0 && <div className="pills" style={{ marginTop: 14 }}>{recommendation.complexityFlags.map((flag) => <span key={flag} className="pill">{flag}</span>)}</div>}

            {error && <div style={{ marginTop: 14, padding: 12, borderRadius: 10, border: "1px solid var(--accent)", background: "var(--accent-bg)", color: "var(--accent)", fontWeight: 600, fontSize: 14 }}>{error}</div>}
          </div>
        )}

        {step > 0 && (
          <div style={{ display: "flex", justifyContent: "space-between", marginTop: 20, alignItems: "center" }}>
            <button className="btn btnGhost" onClick={back}>← {t("nav.back")}</button>
            {step < totalSteps ? (
              <button className="btn btnPrimary" onClick={next} disabled={step === 1 && (!form.businessName.trim() || !form.contactName.trim() || !emailValid)}>
                {t("nav.continue")}
              </button>
            ) : (
              <button
                className="btn btnPrimary"
                onClick={submit}
                disabled={
                  submitting ||
                  !form.businessName.trim() ||
                  !form.contactName.trim() ||
                  !emailValid
                }
              >
                {submitting ? t("nav.submitting") : t("nav.submit")}
              </button>
            )}
          </div>
        )}

        {step > 0 && <div className="smallNote ecomIntakeDraftNote">{t("draftNote")}</div>}
      </div>
    </div>
  );
}

function ReviewRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="ecomReviewRow">
      <span className="ecomReviewLabel">{label}</span>
      <span className="ecomReviewValue">{value}</span>
    </div>
  );
}
