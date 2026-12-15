"use client";

import { useEffect, useRef, type ReactNode } from "react";

export default function InquiryHeading({ title, description, step, total, counter }: {
  title: ReactNode;
  description?: ReactNode;
  step: number;
  total: number;
  counter?: string;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  const previousStep = useRef(step);

  useEffect(() => {
    if (step === previousStep.current) return;
    previousStep.current = step;
    heading.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [step]);

  return (
    <header className="customerHeading">
      {counter && <p className="customerMeta">{counter}</p>}
      <h1 className="customerTitle" tabIndex={-1} ref={heading}>{title}</h1>
      {description && <p className="customerIntro">{description}</p>}
      {step > 0 && <progress className="customerProgress" value={step} max={total} aria-hidden="true" />}
    </header>
  );
}
