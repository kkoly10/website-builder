"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { useProtectLocaleDraft } from "@/i18n/draftGuard";
import { normalizePhone } from "@/lib/phone";
import styles from "../intake.module.css";

type SlotDay = { date: string; times: string[] };
type BookingResult = { status: "confirmed" | "pending"; timeLabel: string };

export default function StartClient({ projectType }: { projectType?: "web_app" }) {
  const t = useTranslations("start");
  const locale = useLocale();
  const [form, setForm] = useState({ name: "", email: "", phone: "", goal: "", availability: "" });
  const [slots, setSlots] = useState<SlotDay[] | null>(null);
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<BookingResult | null>(null);
  useProtectLocaleDraft(Boolean(time || Object.values(form).some((value) => value.trim())), !result);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/book-discovery-call/slots", { signal: controller.signal })
      .then((response) => response.json())
      .then((data) => {
        const days: SlotDay[] = data.ok ? data.slots ?? [] : [];
        setSlots(days);
        setDate(days[0]?.date ?? "");
      })
      .catch(() => {
        if (!controller.signal.aborted) setSlots([]);
      });
    return () => controller.abort();
  }, []);

  const hasSlots = Boolean(slots?.length);
  const validEmail = /^\S+@\S+\.\S+$/.test(form.email.trim());
  const dayLabel = (value: string) => new Intl.DateTimeFormat(locale, {
    weekday: "short", month: "short", day: "numeric", timeZone: "UTC",
  }).format(new Date(`${value}T12:00:00Z`));
  const timeLabel = (value: string) => new Intl.DateTimeFormat(locale, {
    hour: "numeric", minute: "2-digit", timeZone: "UTC",
  }).format(new Date(`2000-01-01T${value}:00Z`));

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting || slots === null) return;
    setError("");

    const name = form.name.trim();
    const projectGoal = form.goal.trim();
    const availability = form.availability.trim();
    const phone = form.phone.trim() ? normalizePhone(form.phone) : "";
    if (!name) return setError(t("errorNameRequired"));
    if (!validEmail) return setError(t("errorInvalidEmail"));
    if (phone === null) return setError(t("errorInvalidPhone"));
    if (!projectGoal) return setError(t("goalRequired"));
    if (hasSlots && (!date || !time)) return setError(t("slotRequired"));
    if (!hasSlots && !availability) return setError(t("availabilityRequired"));

    const slotLabel = hasSlots ? t("slotLabelFormat", { day: dayLabel(date), time: timeLabel(time) }) : "";
    setSubmitting(true);
    try {
      const response = await fetch("/api/book-discovery-call", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name, email: form.email.trim().toLowerCase(), projectType, projectGoal, locale,
          ...(phone ? { phone } : {}),
          ...(hasSlots ? { selectedSlot: `${date}T${time}:00`, slotLabel } : { availabilityNote: availability }),
        }),
      });
      if (response.status === 409) {
        const remaining = slots.map((day) => day.date === date
          ? { ...day, times: day.times.filter((slot) => slot !== time) }
          : day).filter((day) => day.times.length);
        setSlots(remaining);
        setDate(remaining.find((day) => day.date === date)?.date ?? remaining[0]?.date ?? "");
        setTime("");
        setError(t("slotTaken"));
        return;
      }
      const data = await response.json();
      if (!response.ok || !data.ok) throw new Error(t("errorGeneric"));
      setResult({ status: data.status === "confirmed" ? "confirmed" : "pending", timeLabel: slotLabel });
    } catch {
      setError(t("errorGeneric"));
    } finally {
      setSubmitting(false);
    }
  }

  if (result) {
    const confirmed = result.status === "confirmed";
    return (
      <section className={styles.summary} role="status">
        <h2>{t(confirmed ? "confirmedTitle" : "successTitle")}</h2>
        {confirmed && result.timeLabel && <p><strong>{result.timeLabel}</strong></p>}
        <p>{t(confirmed ? "successBodyScheduled" : "successBody")}</p>
        <Link href="/process" className="btn btnQuiet">{t("successCta")}</Link>
      </section>
    );
  }

  return (
    <form onSubmit={submit} className={styles.questions} noValidate>
      <div className={styles.columns}>
        <div className={styles.field}>
          <label htmlFor="dc-name">{t("nameLabel")}</label>
          <input id="dc-name" className="input" required autoComplete="name" value={form.name}
            onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder={t("namePlaceholder")} />
        </div>
        <div className={styles.field}>
          <label htmlFor="dc-email">{t("emailLabel")}</label>
          <input id="dc-email" type="email" className="input" required autoComplete="email" value={form.email}
            onChange={(event) => setForm({ ...form, email: event.target.value })} placeholder={t("emailPlaceholder")} />
        </div>
        <div className={styles.field}>
          <label htmlFor="dc-phone">{t("phoneLabel")}</label>
          <input id="dc-phone" type="tel" className="input" autoComplete="tel" inputMode="tel" maxLength={32} value={form.phone}
            onChange={(event) => setForm({ ...form, phone: event.target.value })} placeholder={t("phonePlaceholder")} />
        </div>
      </div>
      <div className={styles.field}>
        <label htmlFor="dc-goal">{t("goalLabel")}</label>
        <textarea id="dc-goal" className="textarea" rows={3} required maxLength={1200} value={form.goal}
          onChange={(event) => setForm({ ...form, goal: event.target.value })} placeholder={t("goalPlaceholder")} />
      </div>
      {slots === null ? (
        <p role="status" className={styles.note}>{t("slotPickerLoading")}</p>
      ) : hasSlots ? (
        <fieldset className={styles.questionGroup}>
          <legend>{t("slotPickerLabel")}</legend>
          <div className={styles.inlineOptions}>
            {slots.map((day) => (
              <button key={day.date} type="button" aria-pressed={date === day.date} className={styles.inlineOption}
                onClick={() => { if (day.date !== date) { setDate(day.date); setTime(""); } }}>
                {dayLabel(day.date)}
              </button>
            ))}
          </div>
          <div className={styles.inlineOptions}>
            {slots.find((day) => day.date === date)?.times.map((slot) => (
              <button key={slot} type="button" aria-pressed={slot === time} className={styles.inlineOption}
                onClick={() => setTime(slot)}>{timeLabel(slot)}</button>
            ))}
          </div>
          <p className={styles.note}>{t("slotPickerTimezone")}</p>
        </fieldset>
      ) : (
        <div className={styles.field}>
          <label htmlFor="dc-availability">{t("availabilityLabel")}</label>
          <p id="dc-availability-note" className={styles.note}>{t("slotPickerNoSlots")}</p>
          <textarea id="dc-availability" className="textarea" rows={3} required maxLength={1200}
            aria-describedby="dc-availability-note" value={form.availability}
            onChange={(event) => setForm({ ...form, availability: event.target.value })} placeholder={t("availabilityPlaceholder")} />
        </div>
      )}
      {error && <p className="error" role="alert">{error}</p>}
      <div className={styles.actions}>
        <button className={`btn btnPrimary ${styles.bookingButton}`} type="submit" disabled={submitting || slots === null}>
          {t(submitting ? "submitting" : hasSlots ? "reserve" : "submit")}
        </button>
      </div>
    </form>
  );
}
