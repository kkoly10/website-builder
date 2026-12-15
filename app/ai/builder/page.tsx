"use client";

import InquiryHeading from "@/components/site/InquiryHeading";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function AIBuilderPage() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  // Inline error replaces the three alert() dialogs the old version
  // used for required-field validation. Modal alerts are dismissable
  // and leave no visible cue once dismissed, so a customer who
  // dismissed the alert had no idea why "Generate" wasn't progressing.
  const [error, setError] = useState<string | null>(null);

  const [form, setForm] = useState({
    businessName: "",
    industry: "",
    goal: "",
    tone: "Professional",
    useAdvanced: false,
  });

  function next() {
    setError(null);
    setStep((s) => s + 1);
  }

  function back() {
    setError(null);
    setStep((s) => s - 1);
  }

  function generate() {
    if (!form.businessName.trim()) {
      setError("Please enter your business name.");
      setStep(1);
      return;
    }
    if (!form.industry.trim()) {
      setError("Please select an industry.");
      setStep(2);
      return;
    }
    if (!form.goal.trim()) {
      setError("Please select your main goal.");
      setStep(3);
      return;
    }
    setError(null);

    const params = new URLSearchParams({
      businessName: form.businessName,
      industry: form.industry,
      goal: form.goal,
      tone: form.useAdvanced ? form.tone : "Professional",
      advanced: form.useAdvanced ? "true" : "false",
    }).toString();

    router.push(`/ai/preview?${params}`);
  }

  return (
    <div className="customerFrame customerFrameForm customerInquiry">
      <InquiryHeading title="AI website builder" step={step} total={4} counter={`Step ${step} of 4`} />
      {step === 1 && (
        <>
          <label className="fieldLabel" htmlFor="builder-name">What’s your business name?</label>
          <input id="builder-name" className="input" autoComplete="organization"
            type="text"
            placeholder="e.g. Smith Auto Repair"
            value={form.businessName}
            onChange={(e) => setForm({ ...form, businessName: e.target.value })}
          />
        </>
      )}

      {step === 2 && (
        <>
          <label className="fieldLabel" htmlFor="builder-industry">What industry are you in?</label>
          <select id="builder-industry" className="select"
            value={form.industry}
            onChange={(e) => setForm({ ...form, industry: e.target.value })}
          >
            <option value="">Select an industry</option>
            <option>Auto Repair</option>
            <option>Consulting</option>
            <option>Real Estate</option>
            <option>Restaurant</option>
            <option>Cleaning Services</option>
            <option>Other</option>
          </select>
        </>
      )}

      {step === 3 && (
        <>
          <label className="fieldLabel" htmlFor="builder-goal">What is the main goal of your website?</label>
          <select id="builder-goal" className="select"
            value={form.goal}
            onChange={(e) => setForm({ ...form, goal: e.target.value })}
          >
            <option value="">Select a goal</option>
            <option>Generate leads</option>
            <option>Get phone calls</option>
            <option>Book appointments</option>
            <option>Sell services</option>
            <option>Build credibility</option>
          </select>
        </>
      )}

      {step === 4 && (
        <>
          <h2 className="customerSectionTitle">Optional customization</h2>

          <label className="customerCheck">
            <input
              type="checkbox"
              checked={form.useAdvanced}
              onChange={(e) => setForm({ ...form, useAdvanced: e.target.checked })}
            />{" "}
            Enable advanced customization
          </label>

          {form.useAdvanced && (
            <>
              <label className="fieldLabel" htmlFor="builder-tone">Website tone</label>
              <select id="builder-tone" className="select"
                value={form.tone}
                onChange={(e) => setForm({ ...form, tone: e.target.value })}
              >
                <option>Professional</option>
                <option>Friendly</option>
                <option>Bold</option>
                <option>Luxury</option>
                <option>Minimal</option>
              </select>
            </>
          )}
        </>
      )}

      {error ? (
        <p className="customerNotice" role="alert">{error}</p>
      ) : null}

      <div className="customerActions">
        {step > 1 && (
          <button onClick={back} className="btn btnGhost">
            Back
          </button>
        )}

        {step < 4 && (
          <button onClick={next} className="btn btnPrimary">
            Next
          </button>
        )}

        {step === 4 && (
          <button onClick={generate} className="btn btnPrimary">
            Generate draft
          </button>
        )}
      </div>
    </div>
  );
}
