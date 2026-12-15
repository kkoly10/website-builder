import CustomerHeading from "@/components/site/CustomerHeading";
import type { ReactElement } from "react";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { headers } from "next/headers";
import {
  enforceRateLimitDurable,
  getIpFromHeaders,
  rateLimitResponse,
} from "@/lib/rateLimit";

export const dynamic = "force-dynamic";

// Mask an email for public display: keep the first 2 characters of the
// local part + asterisks for the rest + the full domain. "john@example.com"
// → "jo**@example.com". Single-character locals become "j*@example.com".
// Falls back to "—" for missing or malformed input.
function maskEmail(email: string | null | undefined): string {
  if (!email) return "—";
  const at = email.indexOf("@");
  if (at <= 0) return "—";
  const local = email.slice(0, at);
  const domain = email.slice(at + 1);
  const visible = local.slice(0, 2);
  const masked = "*".repeat(Math.max(1, local.length - 2));
  return `${visible}${masked}@${domain}`;
}

// Date-only on the public verify page. The full timestamp is preserved
// in the agreements table for audit; this page is for "is this real?"
// not "exact moment of signature".
function fmtDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleDateString("en-US", {
      month: "long",
      day: "numeric",
      year: "numeric",
      timeZone: "UTC",
    });
  } catch {
    return iso;
  }
}

export default async function VerifyPage({
  params,
}: {
  params: Promise<{ certificateId: string }>;
}) {
  // Certificate IDs are unguessable UUIDs, but throttle anyway to keep
  // this from turning into an oracle for "does this ID exist?". Anyone
  // who needs to verify can do so well under the limit; bots get cut.
  const h = await headers();
  const ip = getIpFromHeaders(h);
  const rl = await enforceRateLimitDurable({
    key: `verify:${ip}`,
    limit: 30,
    windowMs: 60_000,
  });
  if (!rl.ok) {
    // Returning the JSON 429 from rateLimitResponse works fine here even
    // though this is a server page — Next.js surfaces the response.
    return rateLimitResponse(rl.resetAt) as unknown as ReactElement;
  }

  const { certificateId } = await params;

  // accepted_ip dropped from the public SELECT — kept in the DB for
  // audit, but not surfaced to the public verify page.
  const { data } = await supabaseAdmin
    .from("agreements")
    .select(
      "id, body_hash, published_at, accepted_at, accepted_by_email, status, certificate_path, portal_project_id"
    )
    .eq("id", certificateId)
    .maybeSingle();

  // Fetch lead name via portal_project → quote
  let leadName = "";
  if (data?.portal_project_id) {
    const { data: portal } = await supabaseAdmin
      .from("customer_portal_projects")
      .select("quote_id")
      .eq("id", data.portal_project_id)
      .maybeSingle();
    if (portal?.quote_id) {
      const { data: quote } = await supabaseAdmin
        .from("quotes")
        .select("lead_name")
        .eq("id", portal.quote_id)
        .maybeSingle();
      leadName = quote?.lead_name || "";
    }
  }

  const verified = data?.status === "accepted";
  const bucket = process.env.CERTIFICATES_BUCKET || "certificates";

  let downloadUrl: string | null = null;
  if (data?.certificate_path) {
    const { data: signed } = await supabaseAdmin.storage
      .from(bucket)
      .createSignedUrl(data.certificate_path, 60 * 60);
    downloadUrl = signed?.signedUrl ?? null;
  }

  if (!data) {
    return (
      <div className="publicTheme">
        <div className="customerFrame customerFrameForm">
          <CustomerHeading title="Certificate not found" description="We couldn’t find a certificate with this ID." />
        </div>
      </div>
    );
  }

  const maskedEmail = maskEmail(data.accepted_by_email);

  return (
    <div className="publicTheme">
      <div className="customerFrame customerFrameForm customerCertificate">
        <CustomerHeading title="Certificate of Completion">
          <span className="customerCertificateStatus" data-verified={verified}>
            {verified ? "Verified" : `Status: ${data.status}`}
          </span>
        </CustomerHeading>
        <dl className="customerDetails">
          <div><dt>Certificate ID</dt><dd><code>{data.id}</code></dd></div>
          <div><dt>Studio</dt><dd>CrecyStudio · hello@crecystudio.com</dd></div>
          <div><dt>Client</dt><dd>{leadName || "—"} · {maskedEmail}</dd></div>
        </dl>
        <section className="customerSection">
          <h2 className="customerSectionTitle">Audit trail</h2>
          <dl className="customerDetails">
            <div><dt>Agreement published</dt><dd>{fmtDate(data.published_at)}</dd></div>
            <div><dt>Agreement accepted</dt><dd>{fmtDate(data.accepted_at)} · {maskedEmail}</dd></div>
            <div><dt>Document fingerprint (SHA-256)</dt><dd><code>{data.body_hash || "Not available"}</code></dd></div>
          </dl>
        </section>
        {downloadUrl && <div className="customerActions">
          <a className="btn btnPrimary" href={downloadUrl}>Download certificate PDF</a>
        </div>}
        <p className="smallNote customerSection">
          This document constitutes a valid electronic record under the US ESIGN Act (15 U.S.C. § 7001) and EU eIDAS Regulation (No 910/2014) as a Simple Electronic Signature.
          <br />
          Verified by CrecyStudio · <a href="https://crecystudio.com">crecystudio.com</a>
        </p>
      </div>
    </div>
  );
}
