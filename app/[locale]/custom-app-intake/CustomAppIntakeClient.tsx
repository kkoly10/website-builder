"use client";

import { useProtectLocaleDraft } from "@/i18n/draftGuard";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "@/i18n/navigation";
import { useLocale, useTranslations } from "next-intl";
import { trackEvent } from "@/lib/analytics/client";
import { getWebAppPricing } from "@/lib/pricing";
import styles from "../intake.module.css";

const MIN_DESCRIPTION_LENGTH = 21;

type CustomAppFormState = {
  projectDescription: string;
  companyName: string;
  contactName: string;
  targetUsers: string;
  currentSolution: string;
  userScale: string;
  stage: string;
  scopePreference: string;
  timeline: string;
  integrations: string[];
  integrationNotes: string;
  compliance: string[];
  budget: string;
  budgetFlexibility: string;
  decisionMaker: string;
  approvalProcess: string;
  postLaunch: string;
  email: string;
  phone: string;
};

const TARGET_USER_OPTIONS = [
  "internal-team",
  "paying-customers",
  "both",
  "partners",
] as const;

const USER_SCALE_OPTIONS = [
  "under-100",
  "100-1000",
  "1000-10k",
  "10k-plus",
] as const;

const STAGE_OPTIONS = [
  "exploring",
  "validated",
  "funded",
  "replacing",
] as const;

const SCOPE_OPTIONS = [
  "discovery",
  "mvp",
  "full",
  "not-sure",
] as const;

const TIMELINE_OPTIONS = [
  "asap",
  "1-3-months",
  "3-6-months",
  "flexible",
] as const;

const CUSTOM_APP_INTEGRATION_OPTIONS = [
  "Salesforce",
  "HubSpot CRM",
  "Pipedrive",
  "Other CRM",
  "Stripe",
  "PayPal / Braintree",
  "QuickBooks / Xero",
  "Other billing tool",
  "Google SSO",
  "Microsoft / Active Directory",
  "Auth0",
  "Custom login system",
  "Slack",
  "Twilio SMS",
  "Transactional email (SendGrid / Postmark)",
  "Other comms",
  "Internal database / ERP",
  "Google Sheets / Airtable",
  "External vendor API",
  "Other data source",
] as const;

const CUSTOM_APP_COMPLIANCE_OPTIONS = [
  "pci",
  "hipaa",
  "gdpr",
  "wcag",
  "government",
  "none",
] as const;

const CUSTOM_APP_BUDGET_OPTIONS = [
  "15k-30k",
  "30k-60k",
  "60k-100k",
  "100k-plus",
  "guidance",
] as const;

const APPROVAL_OPTIONS = [
  "solo",
  "small-team",
  "board",
  "legal",
  "not-sure",
] as const;

const POST_LAUNCH_OPTIONS = [
  "crecy-manages",
  "internal",
  "full-files",
  "not-decided",
] as const;

function CheckRow({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: () => void;
}) {
  return (
    <label className={styles.checkOption}>
      <input type="checkbox" checked={checked} onChange={onChange} />
      <span>{label}</span>
    </label>
  );
}

type RadioGroupProps = {
  options: readonly string[];
  value: string;
  onChange: (v: string) => void;
  labelFn: (v: string) => string;
  descFn?: (v: string) => string;
};

function RadioGroup({ options, value, onChange, labelFn, descFn }: RadioGroupProps) {
  return (
    <div className={styles.choices}>
      {options.map((option) => (
        <button
          key={option}
          type="button"
          className={styles.choice}
          aria-pressed={value === option}
          onClick={() => onChange(option)}
        >
          <span>
            <span className={styles.choiceName}>{labelFn(option)}</span>
            {descFn && <span className={styles.choiceDetail}>{descFn(option)}</span>}
          </span>
          <span className={styles.choiceIndicator} aria-hidden="true" />
        </button>
      ))}
    </div>
  );
}

export default function CustomAppIntakeClient({ isSaas = false }: { isSaas?: boolean }) {
  const router = useRouter();
  const locale = useLocale();
  const t = useTranslations("customAppIntake");
  const tStep = useTranslations("customAppIntake.stepTitles");

  const [step, setStep] = useState(1);
  const stepHeadingRef = useRef<HTMLHeadingElement>(null);
  const previousStep = useRef(step);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState<CustomAppFormState>({
    projectDescription: "",
    companyName: "",
    contactName: "",
    targetUsers: "",
    currentSolution: "",
    userScale: "",
    stage: "",
    scopePreference: "",
    timeline: "",
    integrations: [],
    integrationNotes: "",
    compliance: [],
    budget: "",
    budgetFlexibility: "",
    decisionMaker: "",
    approvalProcess: "",
    postLaunch: "",
    email: "",
    phone: "",
  });

  useProtectLocaleDraft(form);

  function toggleIntegration(v: string) {
    setForm((p) => ({
      ...p,
      integrations: p.integrations.includes(v)
        ? p.integrations.filter((i) => i !== v)
        : [...p.integrations, v],
    }));
  }

  function toggleCompliance(v: string) {
    setForm((p) => ({
      ...p,
      compliance: p.compliance.includes(v)
        ? p.compliance.filter((i) => i !== v)
        : v === "none" ? [v] : [...p.compliance.filter((i) => i !== "none"), v],
    }));
  }

  const TOTAL_STEPS = 4;

  useEffect(() => {
    if (previousStep.current === step) return;
    previousStep.current = step;
    stepHeadingRef.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [step]);

  function canAdvance() {
    if (step === 1) {
      return (
        form.projectDescription.trim().length >= MIN_DESCRIPTION_LENGTH &&
        form.companyName.trim().length > 0 && form.contactName.trim().length > 0
      );
    }
    return true;
  }

  async function submit() {
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) {
      setError(t("validation.validEmail"));
      return;
    }

    setLoading(true);
    setError("");

    try {
      // Phase 4: compute pricing client-side and pass it to submit-estimate.
      // Mirrors the ops/ecommerce intake pattern. The server stores
      // pricingTruth + tier label + estimate cents from the band.
      const recommendation = getWebAppPricing({
        projectDescription: form.projectDescription,
        targetUsers: form.targetUsers,
        userScale: form.userScale,
        stage: form.stage,
        scopePreference: form.scopePreference,
        timeline: form.timeline,
        integrations: form.integrations,
        integrationNotes: form.integrationNotes,
        compliance: form.compliance,
        budget: form.budget,
        budgetFlexibility: form.budgetFlexibility,
        projectIntent: isSaas ? "saas" : undefined,
      });

      const res = await fetch("/api/submit-estimate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectType: "web_app",
          contactName: form.contactName,
          email: form.email,
          phone: form.phone || undefined,
          preferredLocale: locale,
          pricing: {
            version: recommendation.version,
            lane: recommendation.lane,
            tierKey: recommendation.tierKey,
            tierLabel: recommendation.tierLabel,
            estimateCents: recommendation.band.target * 100,
            estimateLowCents: recommendation.band.min * 100,
            estimateHighCents: recommendation.band.max * 100,
            displayRange: recommendation.displayRange,
            position: recommendation.position,
            isCustomScope: recommendation.isCustomScope,
            reasons: recommendation.reasons,
            estimatorSummary: recommendation.estimatorSummary,
            complexityFlags: recommendation.complexityFlags,
            complexityScore: recommendation.complexityScore,
          },
          intakeRaw: {
            projectIntent: isSaas ? "saas" : undefined,
            companyName: form.companyName,
            projectDescription: form.projectDescription,
            targetUsers: form.targetUsers || null,
            currentSolution: form.currentSolution,
            userScale: form.userScale || null,
            stage: form.stage || null,
            scopePreference: form.scopePreference || null,
            timeline: form.timeline || null,
            integrations: form.integrations,
            integrationNotes: form.integrationNotes,
            compliance: form.compliance,
            budget: form.budget,
            budgetFlexibility: form.budgetFlexibility,
            decisionMaker: form.decisionMaker,
            approvalProcess: form.approvalProcess || null,
            postLaunch: form.postLaunch || null,
          },
        }),
      });

      if (!res.ok) throw new Error(t("validation.submitError"));
      const data = await res.json();
      trackEvent({
        event: "custom_app_intake_submitted",
        metadata: {
          stage: form.stage,
          scope: form.scopePreference,
          timeline: form.timeline,
          targetUsers: form.targetUsers,
          userScale: form.userScale,
        },
      });
      const quoteId = data?.quoteId;
      const quoteToken = data?.quoteToken;
      // Reset before navigating: if router.push is interrupted the
      // customer would otherwise return to a stuck "Submitting..." button.
      setLoading(false);
      if (quoteId) {
        const bookUrl = quoteToken
          ? `/book?quoteId=${encodeURIComponent(quoteId)}&token=${encodeURIComponent(quoteToken)}`
          : `/book?quoteId=${encodeURIComponent(quoteId)}`;
        router.push(bookUrl);
      } else {
        router.push("/contact?type=web_app");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : t("validation.submitError"));
      setLoading(false);
    }
  }

  const stepHeading = step === TOTAL_STEPS ? tStep("4") : t(step === 1 && isSaas ? "saasHeading" : `step${step}.heading`);
  const incompleteScope = !form.targetUsers || !form.timeline || !form.scopePreference || form.scopePreference === "not-sure";

  return (
    <div className={styles.page}>
      <header>
        <p className={styles.stepCount}>
          {t("stepCounter", { current: step, total: TOTAL_STEPS })}
        </p>
        <h1 className={styles.title} ref={stepHeadingRef} tabIndex={-1}>
          {stepHeading}
        </h1>
        {step < TOTAL_STEPS && (
          <p className={styles.lead}>{t(step === 1 ? "briefIntro" : "optionalDetails")}</p>
        )}
      </header>
      <progress className={styles.progress} value={step} max={TOTAL_STEPS} aria-hidden="true" />

      <div className={styles.questions}>
        {step === 1 && (
          <>
            <div className={styles.field}>
              <label htmlFor="app-intake-description">{t("step1.descriptionLabel")}</label>
              <textarea
                id="app-intake-description"
                className="textarea"
                rows={4}
                required
                aria-describedby="app-intake-description-hint"
                placeholder={t("step1.descriptionPlaceholder")}
                value={form.projectDescription}
                onChange={(e) => setForm({ ...form, projectDescription: e.target.value })}
              />
              <p className={styles.note} id="app-intake-description-hint">
                {t("step1.descriptionHint", { minimum: MIN_DESCRIPTION_LENGTH })}
              </p>
            </div>
            <div className={styles.columns}>
              <div className={styles.field}>
                <label htmlFor="app-intake-company">{t("step1.companyLabel")}</label>
                <input
                  id="app-intake-company"
                  className="input"
                  required
                  placeholder={t("step1.companyPlaceholder")}
                  value={form.companyName}
                  onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                />
              </div>
              <div className={styles.field}>
                <label htmlFor="app-intake-name">{t("step1.contactLabel")}</label>
                <input
                  id="app-intake-name"
                  className="input"
                  required
                  placeholder={t("step1.contactPlaceholder")}
                  value={form.contactName}
                  onChange={(e) => setForm({ ...form, contactName: e.target.value })}
                />
              </div>
            </div>
          </>
        )}

        {step === 2 && (
          <>
            <fieldset className={styles.questionGroup}>
              <legend>{t("step2.targetUsersLabel")}</legend>
              <RadioGroup
                options={TARGET_USER_OPTIONS}
                value={form.targetUsers}
                onChange={(v) => setForm({ ...form, targetUsers: v })}
                labelFn={(v) => t(`enums.targetUsers.${v}`)}
              />
            </fieldset>
            <div className={styles.field}>
              <label htmlFor="app-intake-current-solution">{t("step2.currentSolutionLabel")}</label>
              <textarea
                id="app-intake-current-solution"
                className="textarea"
                rows={3}
                placeholder={t("step2.currentSolutionPlaceholder")}
                value={form.currentSolution}
                onChange={(e) => setForm({ ...form, currentSolution: e.target.value })}
              />
            </div>
            <fieldset className={styles.questionGroup}>
              <legend>{t("step2.userScaleLabel")}</legend>
              <RadioGroup
                options={USER_SCALE_OPTIONS}
                value={form.userScale}
                onChange={(v) => setForm({ ...form, userScale: v })}
                labelFn={(v) => t(`enums.userScale.${v}`)}
              />
            </fieldset>
            <fieldset className={styles.questionGroup}>
              <legend>{t("step2.integrationsLabel")}</legend>
              <div className={`${styles.columns} ${styles.checkList}`}>
                {CUSTOM_APP_INTEGRATION_OPTIONS.map((opt) => (
                  <CheckRow
                    key={opt}
                    label={t(`enums.integrations.${opt}`)}
                    checked={form.integrations.includes(opt)}
                    onChange={() => toggleIntegration(opt)}
                  />
                ))}
              </div>
              <div className={styles.field}>
                <label htmlFor="app-intake-integration-notes">{t("step2.integrationNotesLabel")}</label>
                <textarea
                  id="app-intake-integration-notes"
                  className="textarea"
                  rows={2}
                  value={form.integrationNotes}
                  onChange={(e) => setForm({ ...form, integrationNotes: e.target.value })}
                  placeholder={t("step2.integrationNotesPlaceholder")}
                />
              </div>
            </fieldset>
            <fieldset className={styles.questionGroup}>
              <legend>{t("step2.complianceLabel")}</legend>
              <div className={`${styles.columns} ${styles.checkList}`}>
                {CUSTOM_APP_COMPLIANCE_OPTIONS.map((opt) => (
                  <CheckRow
                    key={opt}
                    label={t(`enums.compliance.${opt}`)}
                    checked={form.compliance.includes(opt)}
                    onChange={() => toggleCompliance(opt)}
                  />
                ))}
              </div>
            </fieldset>
          </>
        )}

        {step === 3 && (
          <>
            <fieldset className={styles.questionGroup}>
              <legend>{t("step3.stageLabel")}</legend>
              <RadioGroup
                options={STAGE_OPTIONS}
                value={form.stage}
                onChange={(v) => setForm({ ...form, stage: v })}
                labelFn={(v) => t(`enums.stage.${v}.label`)}
                descFn={(v) => t(`enums.stage.${v}.desc`)}
              />
            </fieldset>
            <fieldset className={styles.questionGroup}>
              <legend>{t("step3.scopeLabel")}</legend>
              <RadioGroup
                options={SCOPE_OPTIONS}
                value={form.scopePreference}
                onChange={(v) => setForm({ ...form, scopePreference: v })}
                labelFn={(v) => t(`enums.scope.${v}.label`)}
                descFn={(v) => t(`enums.scope.${v}.desc`)}
              />
            </fieldset>
            <fieldset className={styles.questionGroup}>
              <legend>{t("step3.timelineLabel")}</legend>
              <RadioGroup
                options={TIMELINE_OPTIONS}
                value={form.timeline}
                onChange={(v) => setForm({ ...form, timeline: v })}
                labelFn={(v) => t(`enums.timeline.${v}`)}
              />
            </fieldset>
            <fieldset className={styles.questionGroup} aria-describedby="app-intake-budget-note">
              <legend>{t("step3.budgetLabel")}</legend>
              <p className={styles.note} id="app-intake-budget-note">{t("step3.budgetNote")}</p>
              <RadioGroup
                options={CUSTOM_APP_BUDGET_OPTIONS}
                value={form.budget}
                onChange={(v) => setForm({ ...form, budget: v })}
                labelFn={(v) => t(`enums.budget.${v}`)}
              />
            </fieldset>
            <div className={styles.field}>
              <label htmlFor="app-intake-decision-maker">{t("step3.decisionMakerLabel")}</label>
              <p className={styles.note} id="app-intake-decision-maker-hint">
                {t("step3.decisionMakerHelper")}
              </p>
              <input
                id="app-intake-decision-maker"
                className="input"
                aria-describedby="app-intake-decision-maker-hint"
                value={form.decisionMaker}
                onChange={(e) => setForm({ ...form, decisionMaker: e.target.value })}
                placeholder={t("step3.decisionMakerPlaceholder")}
              />
            </div>
            <fieldset className={styles.questionGroup}>
              <legend>{t("step3.approvalLabel")}</legend>
              <RadioGroup
                options={APPROVAL_OPTIONS}
                value={form.approvalProcess}
                onChange={(v) => setForm({ ...form, approvalProcess: v })}
                labelFn={(v) => t(`enums.approval.${v}`)}
              />
            </fieldset>
          </>
        )}

        {step === 4 && (
          <>
            <section className={styles.summary}>
              <h2>{t("step4.summaryLabel")}</h2>
              <dl>
                <dt>{t("step4.summaryScope")}</dt>
                <dd>{form.scopePreference ? t(`enums.scope.${form.scopePreference}.label`) : t("notProvided")}</dd>
                <dt>{t("step4.summaryStage")}</dt>
                <dd>{form.stage ? t(`enums.stage.${form.stage}.label`) : t("notProvided")}</dd>
                <dt>{t("step4.summaryTimeline")}</dt>
                <dd>{form.timeline ? t(`enums.timeline.${form.timeline}`) : t("notProvided")}</dd>
                <dt>{t("step4.summaryUsers")}</dt>
                <dd>{form.targetUsers ? t(`enums.targetUsers.${form.targetUsers}`) : t("notProvided")}</dd>
              </dl>
              {incompleteScope && <p className={styles.note}>{t("indicativeEstimate")}</p>}
            </section>

            <section>
              <h2 className={styles.subheading}>{t("step4.nextStep")}</h2>
              <p className={styles.note}>
                <strong>{t("step4.nextStepValue")}</strong> {t("step4.nextStepDetail")}
              </p>
            </section>

            <fieldset className={styles.questionGroup}>
              <legend>{t("step4.contactHeading")}</legend>
              <div className={styles.columns}>
                <div className={styles.field}>
                  <label htmlFor="app-intake-email">{t("step4.emailLabel")}</label>
                  <input
                    id="app-intake-email"
                    className="input"
                    type="email"
                    required
                    placeholder={t("step4.emailPlaceholder")}
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                  />
                </div>
                <div className={styles.field}>
                  <label htmlFor="app-intake-phone">{t("step4.phoneLabel")}</label>
                  <input
                    id="app-intake-phone"
                    className="input"
                    type="tel"
                    placeholder={t("step4.phonePlaceholder")}
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  />
                </div>
              </div>
            </fieldset>

            <fieldset className={styles.questionGroup}>
              <legend>{t("step4.postLaunchLabel")}</legend>
              <RadioGroup
                options={POST_LAUNCH_OPTIONS}
                value={form.postLaunch}
                onChange={(v) => setForm({ ...form, postLaunch: v })}
                labelFn={(v) => t(`enums.postLaunch.${v}`)}
              />
            </fieldset>
            <div className={styles.field}>
              <label htmlFor="app-intake-budget-flex">{t("step4.budgetFlexibilityLabel")}</label>
              <input
                id="app-intake-budget-flex"
                className="input"
                value={form.budgetFlexibility}
                onChange={(e) => setForm({ ...form, budgetFlexibility: e.target.value })}
                placeholder={t("step4.budgetFlexibilityPlaceholder")}
              />
            </div>
            <p className={styles.note}>{t("step4.privacyNote")}</p>
            {error && <p role="alert" className={styles.note}>{error}</p>}
          </>
        )}
      </div>

      <div className={styles.stepActions}>
        {step > 1 && (
          <button type="button" className="btn btnQuiet" onClick={() => setStep(step - 1)}>
            {t("nav.back")}
          </button>
        )}

        {step < TOTAL_STEPS ? (
          <button
            type="button"
            className={`btn btnPrimary ${styles.nextButton}`}
            onClick={() => setStep(step + 1)}
            disabled={!canAdvance()}
          >
            {t("nav.continue")}
          </button>
        ) : (
          <button
            type="button"
            className={`btn btnPrimary ${styles.nextButton}`}
            onClick={submit}
            disabled={loading || !form.email.trim().includes("@")}
          >
            {loading ? t("nav.submitting") : t("nav.submit")}
          </button>
        )}
      </div>
    </div>
  );
}
