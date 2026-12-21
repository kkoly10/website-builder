"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import { useLayoutEffect, useRef, useState } from "react";
import styles from "./screen-preview.module.css";

type ProductScreen = {
  image: string;
  width: number;
  height: number;
  focus: readonly [number, number];
  label: string;
  alt: string;
};

type ScreenProps = {
  screens: [ProductScreen, ...ProductScreen[]];
  name: string;
  caption: string;
};

export default function ScreenPreview({ screens, name, caption }: ScreenProps) {
  const t = useTranslations("work.preview");
  const dialog = useRef<HTMLDialogElement>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<"fit" | "full" | null>(null);
  const [index, setIndex] = useState(0);
  const cover = screens[0];
  const { image, width, height, focus, label, alt } = screens[index];
  const multiple = screens.length > 1;

  // Center the relevant part of each screenshot when it is wider than the phone.
  useLayoutEffect(() => {
    const panel = viewport.current;
    if (mode !== "full" || !panel) return;
    panel.scrollLeft = width * focus[0] - panel.clientWidth / 2;
    panel.scrollTop = height * focus[1] - panel.clientHeight / 2;
  }, [mode, width, height, focus]);

  return (
    <figure className={styles.preview}>
      <Image src={cover.image} alt={cover.alt} width={cover.width} height={cover.height}
        sizes="(max-width: 850px) 92vw, (max-width: 1440px) 54vw, 740px" />
      <dialog className={styles.dialog} ref={dialog} aria-label={name} onClose={() => { setMode(null); setIndex(0); }}
        onClick={event => { if (event.target === event.currentTarget) event.currentTarget.close(); }}>
        <div>
          <div className={styles.tools}>
            <strong>{name}</strong>
            <button type="button" onClick={() => setMode(mode === "full" ? "fit" : "full")}>
              {mode === "full" ? t("fit") : t("actualSize")}
            </button>
            <button type="button" onClick={() => dialog.current?.close()}>{t("close")}</button>
          </div>
          {multiple && (
            <div className={styles.choices} role="group" aria-label={t("choose")}>
              {screens.map((screen, i) => (
                <button type="button" key={screen.image} aria-pressed={index === i}
                  onClick={() => { setIndex(i); setMode("fit"); }}>
                  {screen.label}
                </button>
              ))}
            </div>
          )}
        </div>
        <div ref={viewport} className={styles.viewport} tabIndex={0} role="region" aria-label={label}>
          {mode && (
            <Image key={image} className={mode === "full" ? styles.full : styles.fit} src={image} alt={alt}
              width={width} height={height} unoptimized loading="eager" />
          )}
        </div>
      </dialog>
      <figcaption>
        {caption}
        <button
          type="button"
          className={styles.open}
          aria-label={multiple ? t("openGallery", { name, count: screens.length }) : t("open", { name })}
          aria-haspopup="dialog"
          onClick={() => {
            setMode(window.innerWidth < 760 ? "full" : "fit");
            dialog.current?.showModal();
          }}
        >
          {multiple ? t("gallery", { count: screens.length }) : t("enlarge")}
        </button>
      </figcaption>
    </figure>
  );
}
