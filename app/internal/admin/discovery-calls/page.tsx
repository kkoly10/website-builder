import { redirect } from "next/navigation";
import { createSupabaseServerClient, isAdminUser } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

export const dynamic = "force-dynamic";

// Every booking from the public "Book a discovery call" form lands in
// discovery_calls (app/api/book-discovery-call/route.ts). Before this page
// nothing in the admin area read that table, so a booking was only visible
// in the admin alert email. Read-only list, newest first.

type DiscoveryCallRow = {
  id: string;
  created_at: string;
  lead_name: string | null;
  lead_email: string;
  company: string | null;
  project_type: string | null;
  project_goal: string | null;
  availability_note: string | null;
  scheduled_at: string | null;
  status: string;
  meet_join_url: string | null;
  // Embedded from leads through lead_id. PostgREST returns one object for
  // this many-to-one link; the untyped client calls it an array, so accept both.
  lead: { phone: string | null } | { phone: string | null }[] | null;
};

function leadPhone(row: DiscoveryCallRow): string | null {
  const lead = Array.isArray(row.lead) ? row.lead[0] : row.lead;
  return lead?.phone?.trim() || null;
}

const LIMIT = 200;

function fmtEt(iso: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return (
    new Intl.DateTimeFormat("en-US", {
      timeZone: "America/New_York",
      weekday: "short",
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    }).format(d) + " ET"
  );
}

function statusLabel(status: string): string {
  if (status === "pending") return "Needs a time";
  if (status === "confirmed") return "Scheduled";
  if (status === "completed") return "Completed";
  if (status === "cancelled") return "Cancelled";
  return status;
}

export default async function DiscoveryCallsAdminPage() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login?next=/internal/admin/discovery-calls");
  const admin = await isAdminUser({ userId: user.id, email: user.email });
  if (!admin) redirect("/portal");

  const columns =
    "id, created_at, lead_name, lead_email, company, project_type, project_goal, availability_note, scheduled_at, status, meet_join_url";
  const listCalls = (select: string) =>
    supabaseAdmin.from("discovery_calls").select(select).order("created_at", { ascending: false }).limit(LIMIT);
  // The phone comes from leads through the lead_id link. If that embed
  // fails (for example the link is missing in this database), list the
  // calls without phones rather than showing nothing.
  let { data, error } = await listCalls(`${columns}, lead:leads(phone)`);
  if (error) ({ data, error } = await listCalls(columns));

  const rows = (data ?? []) as unknown as DiscoveryCallRow[];
  const waiting = rows.filter((r) => r.status === "pending").length;

  return (
    <section className="section" style={{ paddingTop: 0 }}>
      <div className="card">
        <div className="cardInner">
          <div className="kicker">
            <span className="kickerDot" aria-hidden="true" />
            Discovery calls
          </div>
          <h1 className="h2">Discovery call bookings</h1>
          <p className="pDark" style={{ marginTop: 4 }}>
            Every request from the &quot;Book a discovery call&quot; form, newest first.
            {rows.length ? ` ${waiting} waiting for a confirmed time.` : ""}
          </p>
        </div>
      </div>

      <div className="card" style={{ marginTop: 16 }}>
        <div className="cardInner">
          {error ? (
            <p className="pDark" role="alert">
              Could not load discovery calls: {error.message}
            </p>
          ) : rows.length === 0 ? (
            <p className="pDark">No discovery calls yet.</p>
          ) : (
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                <thead>
                  <tr style={{ textAlign: "left" }}>
                    <th style={{ padding: 10 }}>Booked</th>
                    <th style={{ padding: 10 }}>Client</th>
                    <th style={{ padding: 10 }}>Requested time</th>
                    <th style={{ padding: 10 }}>Status</th>
                    <th style={{ padding: 10 }}>Call link</th>
                    <th style={{ padding: 10 }}>Project</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={row.id} style={{ borderTop: "1px solid var(--rule)", verticalAlign: "top" }}>
                      <td style={{ padding: 10, whiteSpace: "nowrap" }}>{fmtEt(row.created_at)}</td>
                      <td style={{ padding: 10 }}>
                        <div style={{ fontWeight: 600 }}>{row.lead_name || "—"}</div>
                        <div>
                          <a href={`mailto:${row.lead_email}`}>{row.lead_email}</a>
                        </div>
                        {leadPhone(row) ? (
                          <div>
                            <a href={`tel:${leadPhone(row)!.replace(/[^\d+]/g, "")}`}>{leadPhone(row)}</a>
                          </div>
                        ) : null}
                        {row.company ? <div className="smallNote">{row.company}</div> : null}
                      </td>
                      <td style={{ padding: 10 }}>
                        {row.scheduled_at ? (
                          <div style={{ whiteSpace: "nowrap" }}>{fmtEt(row.scheduled_at)}</div>
                        ) : null}
                        {row.availability_note && !row.scheduled_at ? <div>{row.availability_note}</div> : null}
                        {!row.scheduled_at && !row.availability_note ? "—" : null}
                      </td>
                      <td style={{ padding: 10, whiteSpace: "nowrap" }}>
                        <span className={row.status === "pending" ? "badge badgeHot" : "badge"}>
                          {statusLabel(row.status)}
                        </span>
                      </td>
                      <td style={{ padding: 10 }}>
                        {row.meet_join_url && /^https:\/\//i.test(row.meet_join_url) ? (
                          <a href={row.meet_join_url} target="_blank" rel="noreferrer">
                            Google Meet
                          </a>
                        ) : row.status === "confirmed" ? (
                          <strong>None yet. Email the client a link.</strong>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td style={{ padding: 10, maxWidth: 360 }}>
                        {row.project_type ? <div className="smallNote">{row.project_type}</div> : null}
                        {row.project_goal ? (
                          <details>
                            <summary style={{ cursor: "pointer" }}>
                              {row.project_goal.length > 80 ? `${row.project_goal.slice(0, 80)}…` : row.project_goal}
                            </summary>
                            <p style={{ whiteSpace: "pre-wrap", marginTop: 6 }}>{row.project_goal}</p>
                          </details>
                        ) : null}
                        {!row.project_type && !row.project_goal ? "—" : null}
                        <div className="smallNote" style={{ marginTop: 4, fontFamily: "monospace" }}>
                          {row.id}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {rows.length === LIMIT ? (
                <p className="smallNote" style={{ marginTop: 10 }}>
                  Showing the newest {LIMIT}.
                </p>
              ) : null}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
