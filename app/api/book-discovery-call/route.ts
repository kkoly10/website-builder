import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { enforceRateLimitDurable, getIpFromHeaders, rateLimitResponse } from "@/lib/rateLimit";
import { recordServerEvent } from "@/lib/analytics/server";
import { pickPreferredLocale } from "@/lib/preferredLocale";
import { sendResendEmail } from "@/lib/resend";
import { SITE_URL, FROM_EMAIL, ADMIN_EMAIL } from "@/lib/emailHelpers";
import { captureBackgroundError } from "@/lib/sentry";
import { getCalendarClient, getStandingMeetUrl, isConferenceRejection, runCalendarOp } from "@/lib/googleCalendar";
import { normalizePhone } from "@/lib/phone";
import { type EmailLocale, normalizeEmailLocale, t } from "@/lib/i18n/emailStrings";
import {
  buildDiscoveryClientEmail,
  buildDiscoveryClientEmailScheduled,
  buildDiscoveryAdminEmail,
} from "@/lib/discoveryCallEmails";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Build an RFC 5545-compliant .ics calendar invite string
function buildCalendarInvite(
  uid: string,
  name: string,
  email: string,
  adminEmail: string | null,
  start: Date,
  slotLabel: string,
  meetUrl: string | null,
): string {
  const fmt = (d: Date) => d.toISOString().replace(/[-:.]/g, "").slice(0, 15) + "Z";
  const end = new Date(start.getTime() + 20 * 60 * 1000);
  const now = new Date();
  const esc = (s: string) =>
    s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");

  // When a Meet URL is generated, set it as the event LOCATION (RFC
  // 5545 standard for video conferencing) AND prepend it to the
  // DESCRIPTION so calendar clients that don't render LOCATION as a
  // clickable link still surface the join URL. Apple Calendar, Google
  // Calendar, and Outlook all auto-detect the URL as a join button.
  const descriptionLines = [
    "Your 20-min discovery call with Komlan Kouhiko.",
    ...(meetUrl ? ["", `Join Google Meet: ${meetUrl}`] : []),
    "",
    slotLabel,
  ];
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//CrecyStudio//Discovery Call//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:REQUEST",
    "BEGIN:VEVENT",
    `DTSTART:${fmt(start)}`,
    `DTEND:${fmt(end)}`,
    `DTSTAMP:${fmt(now)}`,
    `UID:${uid}@crecystudio.com`,
    `ORGANIZER;CN=CrecyStudio:mailto:${FROM_EMAIL}`,
    `ATTENDEE;CUTYPE=INDIVIDUAL;ROLE=REQ-PARTICIPANT;PARTSTAT=NEEDS-ACTION;RSVP=TRUE;CN=${esc(name)}:mailto:${email}`,
    ...(adminEmail
      ? [`ATTENDEE;CUTYPE=INDIVIDUAL;ROLE=REQ-PARTICIPANT;PARTSTAT=ACCEPTED;CN=Komlan Kouhiko:mailto:${adminEmail}`]
      : []),
    `SUMMARY:Discovery call — CrecyStudio`,
    ...(meetUrl ? [`LOCATION:${esc(meetUrl)}`] : []),
    `DESCRIPTION:${descriptionLines.map(esc).join("\\n")}`,
    "STATUS:CONFIRMED",
    "SEQUENCE:0",
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return lines.join("\r\n");
}

// Returns UTC offset string like "-04:00" or "-05:00" for America/New_York at the given moment
function getEtOffsetString(referenceDate: Date): string {
  const fmt = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/New_York",
    timeZoneName: "shortOffset",
  });
  const parts = fmt.formatToParts(referenceDate);
  const tzPart = parts.find((p) => p.type === "timeZoneName")?.value ?? "GMT-4";
  // tzPart is like "GMT-4" or "GMT-5"
  const match = tzPart.match(/GMT([+-]\d+)/);
  if (!match) return "-04:00";
  const hours = parseInt(match[1], 10);
  return `${hours < 0 ? "-" : "+"}${String(Math.abs(hours)).padStart(2, "0")}:00`;
}

function parseSelectedSlot(selectedSlot: string): Date | null {
  try {
    // selectedSlot is "2026-05-06T09:00:00" (local ET, no offset)
    // We compute the correct UTC offset for that moment
    const naive = new Date(selectedSlot + "Z"); // treat as UTC first to get a Date
    const offset = getEtOffsetString(naive);
    const withOffset = selectedSlot + offset;
    const result = new Date(withOffset);
    if (isNaN(result.getTime())) return null;
    return result;
  } catch {
    return null;
  }
}

async function maybeCreateCalendarEvent(
  callId: string,
  name: string,
  email: string,
  availabilityNote: string | null,
  selectedSlot: string | null,
  slotLabel: string | null,
): Promise<{ created: boolean; meetUrl: string | null }> {
  const client = await getCalendarClient();
  if (!client) return { created: false, meetUrl: null };
  const { calendar, calendarId } = client;

  // Set when Google refused to attach a Meet conference and the event was
  // created without one; the Meet-missing report below is then redundant.
  let meetRefused = false;
  // With a standing Meet link configured, scheduled events carry it and no
  // per-call conference is requested (Google refuses those for this
  // calendar; see getStandingMeetUrl).
  const standingMeetUrl = getStandingMeetUrl();

  const result = await runCalendarOp("book-discovery-call.calendar_insert", async () => {
    if (selectedSlot) {
      const start = parseSelectedSlot(selectedSlot);
      if (!start) throw new Error("Could not parse selectedSlot: " + selectedSlot);
      const end = new Date(start.getTime() + 20 * 60 * 1000);
      // conferenceDataVersion: 1 is REQUIRED for createRequest to
      // generate a Meet link — without it the API silently ignores
      // the conferenceData payload entirely and returns the event
      // with no entry points. requestId must be unique per request;
      // using callId guarantees idempotency if this insert is retried
      // (Google de-dupes conference creation by requestId).
      const insertScheduled = (withMeet: boolean) =>
        calendar.events.insert({
          calendarId,
          ...(withMeet ? { conferenceDataVersion: 1 } : {}),
          requestBody: {
            summary: `Discovery call — ${name}`,
            description: [
              slotLabel || selectedSlot,
              ...(standingMeetUrl ? [`Join Google Meet: ${standingMeetUrl}`] : []),
              `Review at: ${SITE_URL}/internal/admin/discovery-calls`,
            ].join("\n\n"),
            ...(standingMeetUrl ? { location: standingMeetUrl } : {}),
            start: { dateTime: start.toISOString() },
            end: { dateTime: end.toISOString() },
            status: "confirmed",
            guestsCanSeeOtherGuests: false,
            ...(withMeet
              ? {
                  conferenceData: {
                    createRequest: {
                      requestId: callId,
                      conferenceSolutionKey: { type: "hangoutsMeet" },
                    },
                  },
                }
              : {}),
          },
        });

      if (standingMeetUrl) return await insertScheduled(false);
      try {
        return await insertScheduled(true);
      } catch (err) {
        // Google rejects the Meet request outright ("Invalid conference
        // type value.") when the calendar or the service account cannot
        // create Meet conferences. That used to fail the whole booking:
        // the slot was released and the client was told to wait for a
        // time. Book the slot without a Meet link instead; the studio
        // sends a call link by hand. Any other error still fails as before.
        if (!isConferenceRejection(err)) throw err;
        captureBackgroundError(err, {
          where: "book-discovery-call.meet_refused",
          extra: { callId },
        });
        meetRefused = true;
        return await insertScheduled(false);
      }
    }
    // Pending bookings (no slot selected via the textarea fallback)
    // don't get a Meet link — the calendar event is tentative and
    // gets a real time + Meet attached once the studio responds.
    const now = new Date();
    const end = new Date(now.getTime() + 20 * 60 * 1000);
    return calendar.events.insert({
      calendarId,
      requestBody: {
        summary: `Discovery call — ${name} (${email})`,
        description: `Availability: ${availabilityNote || "not specified"}\n\nReview at: ${SITE_URL}/internal/admin/discovery-calls`,
        start: { dateTime: now.toISOString() },
        end: { dateTime: end.toISOString() },
        status: "tentative",
      },
    });
  });

  // Meet URL lives in conferenceData.entryPoints filtered by
  // entryPointType === "video". The phone/sip entry points exist
  // alongside but aren't useful for an emailed CTA. If the result is
  // null, the calendar event was not created. If only conferencing is
  // pending, the event is valid and can be confirmed without a Meet link.
  if (!result) return { created: false, meetUrl: null };
  if (selectedSlot && standingMeetUrl) return { created: true, meetUrl: standingMeetUrl };
  const entryPoints = result.data.conferenceData?.entryPoints ?? [];
  const meetUrl = entryPoints.find((e) => e.entryPointType === "video")?.uri ?? null;
  if (!meetUrl && selectedSlot && !meetRefused) {
    captureBackgroundError(new Error("Meet URL missing from conferenceData"), {
      where: "book-discovery-call.meet_url_missing",
      extra: {
        callId,
        conferenceStatus: result.data.conferenceData?.createRequest?.status?.statusCode ?? null,
        entryPointTypes: entryPoints.map((e) => e.entryPointType ?? null),
      },
    });
  }
  return { created: true, meetUrl };
}

async function findLeadByEmail(email: string) {
  const res = await supabaseAdmin.from("leads").select("id, phone").eq("email", email).maybeSingle();
  if (!res.error && res.data?.id) {
    return { id: String(res.data.id), phone: (res.data.phone as string | null) ?? null };
  }
  return null;
}

async function createLead(email: string, name: string | null, preferredLocale: string, phone: string | null) {
  const res = await supabaseAdmin
    .from("leads")
    .insert({ email, preferred_locale: preferredLocale })
    .select("id")
    .single();
  if (res.error) throw new Error(res.error.message);
  const id = String(res.data.id);
  if (name || phone) {
    await supabaseAdmin
      .from("leads")
      .update({ ...(name ? { name } : {}), ...(phone ? { phone } : {}) })
      .eq("id", id);
  }
  return id;
}

async function ensureLeadId(email: string, name: string | null, preferredLocale: string, phone: string | null) {
  const existing = await findLeadByEmail(email);
  if (existing?.id) {
    // leads.phone is shared with the client portal and the scope-call flow,
    // and the studio edits it by hand. An unauthenticated form only fills a
    // missing number; it never replaces one. The admin alert still shows
    // the number typed on this booking.
    const fillPhone = phone && !existing.phone?.trim();
    await supabaseAdmin
      .from("leads")
      .update({ preferred_locale: preferredLocale, ...(fillPhone ? { phone } : {}) })
      .eq("id", existing.id);
    return existing.id;
  }
  return await createLead(email, name, preferredLocale, phone);
}

export async function POST(req: Request) {
  try {
    const ip = getIpFromHeaders(req.headers);
    const rl = await enforceRateLimitDurable({ key: `book-discovery-call:${ip}`, limit: 5, windowMs: 60_000 });
    if (!rl.ok) return rateLimitResponse(rl.resetAt);

    const body = await req.json().catch(() => ({})) as Record<string, unknown>;

    const name = String(body.name ?? "").trim();
    const email = String(body.email ?? "").trim().toLowerCase();
    const company = String(body.company ?? "").trim() || null;
    const projectType = String(body.projectType ?? "").trim() || null;
    const projectGoal = String(body.projectGoal ?? "").trim().slice(0, 1200) || null;
    const availabilityNote = String(body.availabilityNote ?? "").trim() || null;
    const selectedSlot = String(body.selectedSlot ?? "").trim() || null;
    const slotLabel = String(body.slotLabel ?? "").trim() || null;
    const phoneInput = String(body.phone ?? "").trim();
    const phone = phoneInput ? normalizePhone(phoneInput) : null;

    if (!name) {
      return NextResponse.json({ ok: false, error: "Name is required." }, { status: 400 });
    }
    if (!email || !email.includes("@")) {
      return NextResponse.json({ ok: false, error: "A valid email address is required." }, { status: 400 });
    }
    if (phoneInput && !phone) {
      return NextResponse.json({ ok: false, error: "Enter a valid phone number or leave it blank." }, { status: 400 });
    }
    if (selectedSlot && !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/.test(selectedSlot)) {
      return NextResponse.json({ ok: false, error: "Choose an available time." }, { status: 400 });
    }
    const slotStart = selectedSlot ? parseSelectedSlot(selectedSlot) : null;
    if (selectedSlot && (!slotStart || slotStart.getTime() <= Date.now())) {
      return NextResponse.json({ ok: false, error: "Choose an available time." }, { status: 400 });
    }
    const requestedAvailability = slotLabel || selectedSlot || availabilityNote;

    const preferredLocale = pickPreferredLocale(body?.locale);
    const emailLang: EmailLocale = normalizeEmailLocale(preferredLocale);
    const leadId = await ensureLeadId(email, name, preferredLocale, phone);

    const insert = await supabaseAdmin
      .from("discovery_calls")
      .insert({
        lead_id: leadId,
        lead_email: email,
        lead_name: name,
        company,
        project_type: projectType,
        ...(projectGoal ? { project_goal: projectGoal } : {}),
        availability_note: requestedAvailability,
        scheduled_at: slotStart?.toISOString() ?? null,
        preferred_locale: preferredLocale,
        status: "pending",
      })
      .select("id")
      .single();

    // 23505 = unique constraint violation. The partial unique index
    // discovery_calls_slot_unique (added in 20260519) makes the slot
    // race-safe: the second concurrent writer for the same scheduled_at
    // gets 23505 and we return a clean 409 so the client can pick a
    // different time. Only triggers for scheduled bookings; pending
    // (no slot) rows are excluded by the index's WHERE clause.
    if (insert.error?.code === "23505") {
      return NextResponse.json(
        {
          ok: false,
          error:
            "That slot was just booked by someone else. Please refresh and choose another time.",
        },
        { status: 409 },
      );
    }
    if (insert.error) throw new Error(insert.error.message);
    const callId = String(insert.data.id);

    const calendar = await maybeCreateCalendarEvent(
      callId,
      name,
      email,
      availabilityNote,
      selectedSlot,
      slotLabel,
    ).catch((error) => {
      captureBackgroundError(error, { where: "book-discovery-call.calendar", extra: { callId } });
      return { created: false, meetUrl: null };
    });

    // Pending rows reserve the slot while Calendar is being updated. Release
    // it if no event was created and retain the requested time for follow-up.
    let confirmed = false;
    if (slotStart) {
      const update = await supabaseAdmin
        .from("discovery_calls")
        .update(calendar.created
          ? { status: "confirmed", meet_join_url: calendar.meetUrl }
          : { scheduled_at: null })
        .eq("id", callId);
      if (update.error) {
        captureBackgroundError(update.error, {
          where: "book-discovery-call.finalize_slot",
          extra: { callId, calendarCreated: calendar.created },
        });
      }
      confirmed = calendar.created && !update.error;
    }
    const confirmedLabel = confirmed ? (slotLabel || selectedSlot) : null;
    const meetUrl = confirmed ? calendar.meetUrl : null;

    // Build .ics invite when a specific slot was booked
    const icsAttachment = slotStart && confirmedLabel
      ? {
          filename: "discovery-call.ics",
          content: buildCalendarInvite(callId, name, email, ADMIN_EMAIL || null, slotStart, confirmedLabel, meetUrl),
          content_type: "text/calendar; method=REQUEST; charset=UTF-8",
        }
      : null;

    try {
      await sendResendEmail({
        to: email,
        from: FROM_EMAIL,
        subject: confirmed
          ? t("discovery.subject_scheduled", emailLang)
          : t("discovery.subject_pending", emailLang),
        html: confirmedLabel
          ? buildDiscoveryClientEmailScheduled(name, confirmedLabel, slotStart, emailLang, meetUrl)
          : buildDiscoveryClientEmail(name, emailLang),
        ...(icsAttachment ? { attachments: [icsAttachment] } : {}),
      });
    } catch (emailErr) {
      captureBackgroundError(emailErr, {
        where: "book-discovery-call.client_confirmation",
        extra: { callId, email, scheduled: confirmed },
      });
    }

    if (ADMIN_EMAIL) {
      try {
        // Admin subject leaves out the email address on purpose. Leaving
        // it in the subject leaked PII into lock-screen notifications and
        // any shared screen; the full email is one click away in the body.
        await sendResendEmail({
          to: ADMIN_EMAIL,
          from: FROM_EMAIL,
          subject: `Discovery call — ${name}${confirmed ? " · scheduled" : " · request"}`,
          html: buildDiscoveryAdminEmail(callId, name, email, company, projectType, requestedAvailability, confirmedLabel, meetUrl, projectGoal, phone),
          ...(icsAttachment ? { attachments: [icsAttachment] } : {}),
        });
      } catch (emailErr) {
        captureBackgroundError(emailErr, {
          where: "book-discovery-call.admin_notification",
          extra: { callId, email, scheduled: confirmed },
        });
      }
    } else {
      console.warn("[book-discovery-call] ADMIN_NOTIFICATION_EMAIL not set — admin alert skipped");
    }

    await recordServerEvent({
      event: "discovery_call_requested",
      page: "/start",
      ip,
      metadata: { callId, preferredLocale, projectType, scheduled: confirmed },
    });

    return NextResponse.json({ ok: true, status: confirmed ? "confirmed" : "pending" });
  } catch (error: any) {
    return NextResponse.json({ ok: false, error: error?.message || "Unknown error" }, { status: 500 });
  }
}
