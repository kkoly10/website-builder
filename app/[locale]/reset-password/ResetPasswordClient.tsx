"use client";

import { Link } from "@/i18n/navigation";
import { useSearchParams } from "next/navigation";
import { useRouter } from "@/i18n/navigation";
import { useTranslations } from "next-intl";
import { useMemo, useState, type FormEvent } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { safeNextPathOr } from "@/lib/redirects";
import ConversionShell from "@/components/site/ConversionShell";

export default function ResetPasswordClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const t = useTranslations("auth");
  const tReset = useTranslations("auth.resetPassword");

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const nextPath = useMemo(
    () => safeNextPathOr(searchParams.get("next"), "/"),
    [searchParams]
  );

  async function handleUpdatePassword(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (password.length < 8) {
      setError(tReset("minLengthError"));
      return;
    }

    if (password !== confirmPassword) {
      setError(tReset("mismatchError"));
      return;
    }

    setSubmitting(true);

    try {
      const supabase = createSupabaseBrowserClient();

      const { error } = await supabase.auth.updateUser({
        password,
      });

      if (error) throw error;

      router.replace(`/login?reset=1&next=${encodeURIComponent(nextPath)}`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : tReset("error"));
      setSubmitting(false);
    }
  }

  return (
    <ConversionShell
      title={tReset("title")}
      subtitle={tReset("subtitle")}
      footer={
        <Link href={`/login?next=${encodeURIComponent(nextPath)}`} className="btn btnGhost" style={{ margin: "0 auto" }}>
          {t("backToLogin")}
        </Link>
      }
    >
      <form onSubmit={handleUpdatePassword}>
        <div>
          <label className="fieldLabel" htmlFor="new-password">{tReset("newPasswordPlaceholder")}</label>
          <input id="new-password"
          className="input"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder={tReset("newPasswordPlaceholder")}
          required
          autoComplete="new-password"
          />
        </div>
        <div>
          <label className="fieldLabel" htmlFor="confirm-password">{tReset("confirmPasswordPlaceholder")}</label>
          <input id="confirm-password"
          className="input"
          type="password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          placeholder={tReset("confirmPasswordPlaceholder")}
          required
          autoComplete="new-password"
          />
        </div>

        <button className="btn btnPrimary" type="submit" disabled={submitting}>
          {submitting ? tReset("submitting") : tReset("submit")}
         
        </button>
      </form>

      {error ? (
        <p className="customerNotice" role="alert">
          <strong>{t("errorPrefix")}</strong> {error}
        </p>
      ) : null}
    </ConversionShell>
  );
}

