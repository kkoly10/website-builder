"use client";

import { useId, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import type { WorkDemos } from "@/lib/public-work";
import styles from "./screen-preview.module.css";

export default function DemoPlayer({ name, demos }: { name: string; demos: WorkDemos }) {
  const t = useTranslations("work");
  const dialog = useRef<HTMLDialogElement>(null);
  const description = useId();
  const [active, setActive] = useState<WorkDemos[number] | null>(null);
  const [failed, setFailed] = useState(false);

  function select(clip: WorkDemos[number]) {
    setFailed(false);
    setActive(clip);
  }

  return (
    <>
      <button type="button" className={styles.watch} aria-haspopup="dialog"
        aria-label={t("demo.open", { name })}
        onClick={() => { select(demos[0]); dialog.current?.showModal(); }}>
        <svg aria-hidden="true" width="14" height="16" viewBox="0 0 14 16" fill="currentColor">
          <path d="M1 1v14l12-7z" />
        </svg>
        {t("demo.watch")}
      </button>
      <dialog ref={dialog} className={`${styles.dialog} ${styles.player}`}
        aria-label={t("demo.open", { name })}
        onClose={() => setActive(null)}
        onClick={event => { if (event.target === event.currentTarget) event.currentTarget.close(); }}>
        <div>
          <div className={styles.tools}>
            <strong>{name} · {t("demo.duration")}</strong>
            <button type="button" onClick={() => dialog.current?.close()}>{t("preview.close")}</button>
          </div>
          {demos.length > 1 && (
            <div className={styles.choices} role="group" aria-label={t("demo.choose")}>
              {demos.map(clip => (
                <button key={clip} type="button" aria-pressed={clip === active} onClick={() => select(clip)}>
                  {t(`demo.${clip}.title`)}
                </button>
              ))}
            </div>
          )}
        </div>
        {active && (
          <div className={styles.playback}>
            {failed ? (
              <a href={`/work-in-view/demos/${active}.mp4`}>{t("demo.fallback")}</a>
            ) : (
              <video key={active} controls playsInline muted autoPlay
                src={`/work-in-view/demos/${active}.mp4`}
                aria-label={t(`demo.${active}.title`)} aria-describedby={description}
                onError={() => setFailed(true)} />
            )}
            <p id={description} aria-live="polite">{t(`demo.${active}.description`)}</p>
          </div>
        )}
      </dialog>
    </>
  );
}
