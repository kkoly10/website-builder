import CustomerHeading from "@/components/site/CustomerHeading";
export default function AIExplainerPage() {
  return (
    <div className="customerFrame">
      <CustomerHeading title="AI website builder" description="Create a draft from a few details about your business. Preview it and edit the content before taking the next step.">
        <div className="customerActions">
          <a className="btn btnPrimary" href="/ai/builder">Start building</a>
          <a className="customerActionLink" href="/build">Get a custom quote</a>
        </div>
      </CustomerHeading>
      <div className="customerList">
        <section>
          <h2>AI-generated draft</h2>
          <p>Build a first version for a small business or a project you’re validating. Choose an industry and goal, then edit the draft to fit.</p>
        </section>
        <section>
          <h2>Custom website</h2>
          <p>Work with CrecyStudio on a design and development plan shaped around your content, integrations, and business goals.</p>
        </section>
      </div>
    </div>
  );
}
