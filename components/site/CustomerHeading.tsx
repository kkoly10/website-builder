import type { ReactNode } from "react";

export default function CustomerHeading({ title, description, meta, children }: {
  title: ReactNode;
  description?: ReactNode;
  meta?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <header className="customerHeading">
      <h1 className="customerTitle">{title}</h1>
      {description && <p className="customerIntro">{description}</p>}
      {meta && <p className="customerMeta">{meta}</p>}
      {children}
    </header>
  );
}
