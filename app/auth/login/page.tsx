import ConversionShell from "@/components/site/ConversionShell";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  createSupabaseServerClient,
  isAdminEmail,
  safeNextPath,
} from "@/lib/supabase/server";

type SearchParams = {
  error?: string;
  message?: string;
  next?: string;
  token?: string;
  email?: string;
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams?: Promise<SearchParams> | SearchParams;
}) {
  const sp = (await Promise.resolve(searchParams || {})) as SearchParams;

  const error = sp.error || "";
  const message = sp.message || "";
  const next = safeNextPath(sp.next || null);
  const token = sp.token || "";
  const prefillEmail = sp.email || "";

  async function signIn(formData: FormData) {
    "use server";

    const email = String(formData.get("email") || "").trim().toLowerCase();
    const password = String(formData.get("password") || "");
    const nextRaw = String(formData.get("next") || "");
    const tokenRaw = String(formData.get("token") || "");

    const nextPath = safeNextPath(nextRaw);

    if (!email || !password) {
      redirect(
        `/auth/login?error=${encodeURIComponent(
          "Email and password are required."
        )}${nextPath ? `&next=${encodeURIComponent(nextPath)}` : ""}${
          tokenRaw ? `&token=${encodeURIComponent(tokenRaw)}` : ""
        }&email=${encodeURIComponent(email)}`
      );
    }

    const supabase = await createSupabaseServerClient();

    // FIXED: Properly aliased 'error' to 'authError'
    const { data, error: authError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (authError || !data.user) {
      redirect(
        `/auth/login?error=${encodeURIComponent(
          authError?.message || "Invalid login credentials."
        )}${nextPath ? `&next=${encodeURIComponent(nextPath)}` : ""}${
          tokenRaw ? `&token=${encodeURIComponent(tokenRaw)}` : ""
        }&email=${encodeURIComponent(email)}`
      );
    }

    const userEmail = data.user.email?.toLowerCase() || "";
    const admin = isAdminEmail(userEmail);

    if (admin) {
      if (nextPath && nextPath.startsWith("/internal")) {
        redirect(nextPath);
      }
      redirect("/internal/admin");
    }

    // Customer flow: Fixed trailing slash bug. Now accepts "/portal" and "/portal/xyz"
    if (nextPath && nextPath.startsWith("/portal")) {
      redirect(nextPath);
    }

    if (tokenRaw) {
      redirect(`/portal/${tokenRaw}`);
    }

    // Fallback if customer logs in without a portal link
    redirect("/portal");
  }

  return (
    <div className="publicTheme">
      <ConversionShell
        title="Sign in"
        subtitle="Use your CrecyStudio account to open your workspace."
        flash={message}
        footer={token ? (
          <Link href={`/auth/create-account?token=${encodeURIComponent(token)}${prefillEmail ? `&email=${encodeURIComponent(prefillEmail)}` : ""}`}>
            Create your client account
          </Link>
        ) : "Use the portal link from your quote or call email to create a client account."}
      >
        {error && <p className="customerNotice" role="alert">{error}</p>}
        <form action={signIn}>
          <input type="hidden" name="next" value={next || ""} />
          <input type="hidden" name="token" value={token} />
          <div>
            <label className="fieldLabel" htmlFor="portal-login-email">Email</label>
            <input className="input" id="portal-login-email" name="email" type="email" autoComplete="email" defaultValue={prefillEmail} required />
          </div>
          <div>
            <label className="fieldLabel" htmlFor="portal-login-password">Password</label>
            <input className="input" id="portal-login-password" name="password" type="password" autoComplete="current-password" required />
          </div>
          <button type="submit" className="btn btnPrimary">Sign in</button>
        </form>
      </ConversionShell>
    </div>
  );
}
