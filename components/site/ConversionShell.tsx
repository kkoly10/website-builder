import type { ReactNode } from "react";
import CustomerHeading from "./CustomerHeading";

export default function ConversionShell({ title, subtitle, flash, children, footer }: {
  title: string;
  subtitle?: string;
  flash?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <div className="customerFrame customerFrameNarrow customerAccount">
      <CustomerHeading title={title} description={subtitle} />
      {flash && <p className="customerNotice" role="status">{flash}</p>}
      {children}
      {footer && <div className="customerActions">{footer}</div>}
    </div>
  );
}
