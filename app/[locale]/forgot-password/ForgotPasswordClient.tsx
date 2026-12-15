"use client";

import { Link } from "@/i18n/navigation";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { useMemo, useState, type FormEvent } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { safeNextPathOr } from "@/lib/redirects";
import ConversionShell from "@/components/site/ConversionShell";

export default function ForgotPasswordClient() {
  const searchParams = useSearchParams();
  const t = useTranslations("auth");
  const tForgot = useTranslations("auth.forgotPassword");

  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const nextPath = useMemo(
    () => safeNextPathOr(searchParams.get("next"), "/"),
    [searchParams]
  );

  async function handleResetEmail(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);
    setSubmitting(true);

    try {
      const supabase = createSupabaseBrowserClient();
      const origin = window.location.origin;

      // Goes to callback first, then callback redirects to /reset-password
      const redirectTo = `${origin}/auth/callback?next=${encodeURIComponent("/reset-password")}`;

      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo,
      });

      if (error) throw error;

      setMessage(tForgot("success"));
    } catch (err) {
      setError(err instanceof Error ? err.message : tForgot("error"));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <ConversionShell
      title={tForgot("title")}
      subtitle={tForgot("subtitle")}
      footer={
        <Link href={`/login?next=${encodeURIComponent(nextPath)}`} className="btn btnGhost" style={{ margin: "0 auto" }}>
          {t("backToLogin")}
        </Link>
      }
    >
      <form onSubmit={handleResetEmail}>
        <div>
          <label className="fieldLabel" htmlFor="recovery-email">{t("emailLabel")}</label>
          <input
            id="recovery-email"
            className="input"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={t("emailPlaceholder")}
            required
            autoComplete="email"
          />
        </div>

        <button className="btn btnPrimary" type="submit" disabled={submitting}>
          {submitting ? tForgot("submitting") : tForgot("submit")}
         
        </button>
      </form>

      {message ? (
        <p className="customerNotice" role="status">
          {message}
        </p>
      ) : null}

      {error ? (
        <p className="customerNotice" role="alert">
          <strong>{t("errorPrefix")}</strong> {error}
        </p>
      ) : null}
    </ConversionShell>
  );
}

