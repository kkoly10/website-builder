"use client";

import CustomerHeading from "@/components/site/CustomerHeading";
// app/error.tsx
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="publicTheme">
      <div className="customerFrame customerFrameForm">
        <CustomerHeading title="Something went wrong" description="Try again or contact us if the problem persists." />
        <div className="customerActions">
          <button onClick={reset} className="btn btnPrimary">Try again</button>
          <a href="/" className="customerActionLink">Back to home</a>
        </div>
      </div>
    </div>
  );
}
