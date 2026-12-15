"use client";

import { useEffect, useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { useProtectLocaleDraft } from "@/i18n/draftGuard";
import styles from "../intake.module.css";

type Props = { quoteId: string; quoteToken?: string };
type SuccessState = { callRequestId?: string; nextUrl?: string } | null;

const LAST_QUOTE_KEY = "crecystudio:lastQuoteId";
const LAST_QUOTE_TOKEN_KEY = "crecystudio:lastQuoteToken";

const BEST_TIME_KEYS = ["Morning", "Midday", "Afternoon", "Evening", "Flexible"] as const;

function detectTimezone() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "America/New_York";
  } catch {
    return "America/New_York";
  }
}

function readQuoteIdFromUrl() {
  try {
    const sp = new URLSearchParams(window.location.search);
    return String(sp.get("quoteId") || sp.get("id") || "").trim();
  } catch {
    return "";
  }
}

function readQuoteTokenFromUrl() {
  try {
    const sp = new URLSearchParams(window.location.search);
    return String(sp.get("token") || sp.get("quoteToken") || "").trim();
  } catch {
    return "";
  }
}

export default function BookClient({ quoteId, quoteToken }: Props) {
  const locale = useLocale();
  const t = useTranslations("book.form");
  const tSuccess = useTranslations("book.success");
  const tBestTimes = useTranslations("book.form.bestTimes");

  const [effectiveQuoteId, setEffectiveQuoteId] = useState<string>((quoteId || "").trim());
  const [effectiveQuoteToken, setEffectiveQuoteToken] = useState<string>((quoteToken || "").trim());
  const [bestTimeToCall, setBestTimeToCall] = useState("");
  const [preferredTimes, setPreferredTimes] = useState("");
  const [timezone, setTimezone] = useState("America/New_York");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState<SuccessState>(null);
  useProtectLocaleDraft(Boolean(bestTimeToCall || preferredTimes || notes), !success);

  useEffect(() => {
    const fromProp = (quoteId || "").trim();
    const tokenFromProp = (quoteToken || "").trim();
    if (fromProp) {
      setEffectiveQuoteId(fromProp);
      try { window.localStorage.setItem(LAST_QUOTE_KEY, fromProp); } catch {}
    }
    if (tokenFromProp) {
      setEffectiveQuoteToken(tokenFromProp);
      try { window.localStorage.setItem(LAST_QUOTE_TOKEN_KEY, tokenFromProp); } catch {}
    }
    if (fromProp || tokenFromProp) return;

    const fromUrl = readQuoteIdFromUrl();
    const tokenFromUrl = readQuoteTokenFromUrl();
    if (fromUrl) {
      setEffectiveQuoteId(fromUrl);
      try { window.localStorage.setItem(LAST_QUOTE_KEY, fromUrl); } catch {}
    }
    if (tokenFromUrl) {
      setEffectiveQuoteToken(tokenFromUrl);
      try { window.localStorage.setItem(LAST_QUOTE_TOKEN_KEY, tokenFromUrl); } catch {}
    }
    if (fromUrl || tokenFromUrl) return;

    try {
      const fromStorage = String(window.localStorage.getItem(LAST_QUOTE_KEY) || "").trim();
      const tokenFromStorage = String(window.localStorage.getItem(LAST_QUOTE_TOKEN_KEY) || "").trim();
      if (fromStorage) setEffectiveQuoteId(fromStorage);
      if (tokenFromStorage) setEffectiveQuoteToken(tokenFromStorage);
    } catch {}
  }, [quoteId, quoteToken]);

  useEffect(() => {
    setTimezone(detectTimezone());
  }, []);

  const portalPath = useMemo(
    () => (effectiveQuoteToken ? `/portal/${encodeURIComponent(effectiveQuoteToken)}` : "/portal"),
    [effectiveQuoteToken]
  );
  const nextUrl = success?.nextUrl || portalPath;
  const loginHref = useMemo(() => `/login?next=${encodeURIComponent(nextUrl)}`, [nextUrl]);
  const signupHref = useMemo(() => `/signup?next=${encodeURIComponent(nextUrl)}`, [nextUrl]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (loading) return;
    if (!effectiveQuoteId) {
      setError(t("missingQuote"));
      return;
    }

    setLoading(true);

    try {
      // bestTimeToCall stays English literal — the API and admin pipeline
      // expect it that way. Display label is rendered via tBestTimes() below.
      const res = await fetch(`/api/request-call?quoteId=${encodeURIComponent(effectiveQuoteId)}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          quoteId: effectiveQuoteId,
          quoteToken: effectiveQuoteToken || undefined,
          bestTimeToCall,
          preferredTimes,
          timezone,
          notes,
          preferredLocale: locale,
        }),
      });

      const json = await res.json();
      if (!res.ok) throw new Error(json?.error || t("submitError"));
      setSuccess({ callRequestId: json?.callRequestId, nextUrl: json?.nextUrl });

      try {
        window.localStorage.setItem(LAST_QUOTE_KEY, effectiveQuoteId);
        if (effectiveQuoteToken) {
          window.localStorage.setItem(LAST_QUOTE_TOKEN_KEY, effectiveQuoteToken);
        }
      } catch {}
    } catch (err) {
      setError(err instanceof Error ? err.message : t("submitError"));
    } finally {
      setLoading(false);
    }
  }

  if (success) {
    return (
      <div className={styles.page}>
        <h1 className={styles.title}>{tSuccess("title")}</h1>
        <p className={styles.lead}>{tSuccess("body")}</p>
        <div className={styles.stepActions}>
          <a className="btn btnPrimary" href={nextUrl}>{tSuccess("openPortal")}</a>
          <Link className="btn btnQuiet" href={signupHref} prefetch={false}>{tSuccess("createAccount")}</Link>
          <Link className="btn btnQuiet" href={loginHref} prefetch={false}>{tSuccess("logIn")}</Link>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <header className={styles.intro}>
        <h1 className={styles.title}>{t("title")}</h1>
        <p className={styles.lead}>{t("subtitle")}</p>
      </header>
      <form onSubmit={onSubmit} className={styles.questions}>
        <div className={styles.field}>
          <label htmlFor="scoping-time">{t("bestTimeLabel")}</label>
          <select id="scoping-time" className="select" value={bestTimeToCall} onChange={(e) => setBestTimeToCall(e.target.value)} required>
            <option value="">{t("bestTimePlaceholder")}</option>
            {BEST_TIME_KEYS.map((key) => <option key={key} value={key}>{tBestTimes(key)}</option>)}
          </select>
        </div>
        <div className={styles.columns}>
          <div className={styles.field}>
            <label htmlFor="scoping-availability">{t("preferredTimesLabel")}</label>
            <input id="scoping-availability" className="input" value={preferredTimes} onChange={(e) => setPreferredTimes(e.target.value)} placeholder={t("preferredTimesPlaceholder")} />
          </div>
          <div className={styles.field}>
            <label htmlFor="scoping-timezone">{t("timezoneLabel")}</label>
            <input id="scoping-timezone" className="input" value={timezone} onChange={(e) => setTimezone(e.target.value)} />
          </div>
        </div>
        <div className={styles.field}>
          <label htmlFor="scoping-notes">{t("notesLabel")}</label>
          <textarea id="scoping-notes" className="textarea" value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} placeholder={t("notesPlaceholder")} />
        </div>
        {error && <p className="error" role="alert">{error}</p>}
        <div className={styles.actions}>
          <button className={`btn btnPrimary ${styles.bookingButton}`} type="submit" disabled={loading || !effectiveQuoteId}>
            {loading ? t("submitting") : t("submit")}
          </button>
        </div>
      </form>
    </div>
  );
}
