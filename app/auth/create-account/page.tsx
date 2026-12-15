import ConversionShell from "@/components/site/ConversionShell";
// app/auth/create-account/page.tsx
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  createSupabaseServerClient,
  getSiteUrl,
  normalizeEmail,
  safeNextPath,
} from "@/lib/supabase/server";

type SearchParams = {
  token?: string;
  error?: string;
  message?: string;
  email?: string;
};

export default async function CreateAccountPage({
  searchParams,
}: {
  searchParams?: Promise<SearchParams> | SearchParams;
}) {
  const sp = (await Promise.resolve(searchParams || {})) as SearchParams;

  const token = sp.token || "";
  const error = sp.error || "";
  const message = sp.message || "";
  const prefillEmail = sp.email || "";

  async function createAccount(formData: FormData) {
    "use server";

    const token = String(formData.get("token") || "").trim();
    // NFC-normalize so the project-lead email comparison below is
    // homograph-safe — without this an attacker could register
    // `émail@…` (decomposed: e + U+0301) against a legitimate lead
    // stored as `émail@…` (precomposed: U+00E9) and pass the
    // `projectLeadEmail !== email` check that's supposed to gate
    // portal account creation to the original lead.
    const email = normalizeEmail(String(formData.get("email") || ""));
    const password = String(formData.get("password") || "");

    if (!token) {
      redirect(
        `/auth/create-account?error=${encodeURIComponent(
          "Missing portal token."
        )}`
      );
    }

    if (!email || !password) {
      redirect(
        `/auth/create-account?token=${encodeURIComponent(
          token
        )}&error=${encodeURIComponent(
          "Email and password are required."
        )}&email=${encodeURIComponent(email)}`
      );
    }

    if (password.length < 6) {
      redirect(
        `/auth/create-account?token=${encodeURIComponent(
          token
        )}&error=${encodeURIComponent(
          "Password must be at least 6 characters."
        )}&email=${encodeURIComponent(email)}`
      );
    }

    const supabase = await createSupabaseServerClient();

    // Verify token belongs to a project and email matches that project lead
    const { data: project, error: projectError } = await supabase
      .from("projects")
      .select("id, quote_id, lead_email, portal_token")
      .eq("portal_token", token)
      .single();

    if (projectError || !project) {
      redirect(
        `/auth/create-account?token=${encodeURIComponent(
          token
        )}&error=${encodeURIComponent("Invalid or expired portal link.")}`
      );
    }

    const projectLeadEmail = normalizeEmail(project.lead_email);

    if (!projectLeadEmail || projectLeadEmail !== email) {
      redirect(
        `/auth/create-account?token=${encodeURIComponent(
          token
        )}&error=${encodeURIComponent(
          `This portal is linked to ${projectLeadEmail || "another email"}. Use that email to create the account.`
        )}&email=${encodeURIComponent(email)}`
      );
    }

    const nextPath = `/portal/${token}`;
    const emailRedirectTo = `${getSiteUrl()}auth/callback?next=${encodeURIComponent(
      nextPath
    )}`;

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo,
      },
    });

    if (error) {
      redirect(
        `/auth/create-account?token=${encodeURIComponent(
          token
        )}&error=${encodeURIComponent(error.message)}&email=${encodeURIComponent(
          email
        )}`
      );
    }

    // Best effort: mark client status as invited/account_created if your schema allows it
    // We keep it generic/safe and ignore failures.
    try {
      await supabase
        .from("projects")
        .update({ client_status: "account_created" })
        .eq("id", project.id);
    } catch {
      // ignore
    }

    // If email confirmation is OFF, Supabase may return a session immediately
    if (data.session) {
      redirect(nextPath);
    }

    redirect(
      `/auth/login?message=${encodeURIComponent(
        "Account created. Check your email to confirm, then sign in."
      )}&next=${encodeURIComponent(nextPath)}&token=${encodeURIComponent(
        token
      )}&email=${encodeURIComponent(email)}`
    );
  }

  return (
    <div className="publicTheme">
      <ConversionShell
        title="Create client account"
        subtitle="Open your project workspace to share files and track progress."
        flash={message}
        footer={<Link href={`/auth/login${token ? `?token=${encodeURIComponent(token)}` : ""}${prefillEmail ? `${token ? "&" : "?"}email=${encodeURIComponent(prefillEmail)}` : ""}`}>
          Already have an account? Sign in
        </Link>}
      >
        {!token && <p className="customerNotice" role="alert">Use the client portal link from your quote or call email to create an account.</p>}
        {error && <p className="customerNotice" role="alert">{error}</p>}
        <form action={createAccount}>
          <input type="hidden" name="token" value={token} />
          <div>
            <label className="fieldLabel" htmlFor="portal-create-email">Email on your quote</label>
            <input className="input" id="portal-create-email" name="email" type="email" autoComplete="email" defaultValue={prefillEmail} required />
          </div>
          <div>
            <label className="fieldLabel" htmlFor="portal-create-password">Password</label>
            <input className="input" id="portal-create-password" name="password" type="password" autoComplete="new-password" minLength={6} required />
            <p className="smallNote">Use at least 6 characters.</p>
          </div>
          <button type="submit" className="btn btnPrimary" disabled={!token}>Create account</button>
        </form>
      </ConversionShell>
    </div>
  );
}
