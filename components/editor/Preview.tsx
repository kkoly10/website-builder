"use client";

import { Page } from "../../lib/editorState";

type Props = {
  page: Page;
  selectedSectionId: string | null;
  selectSection: (id: string) => void;
};

export default function Preview({ page, selectedSectionId, selectSection }: Props) {
  return (
    <div>
      {page.sections.map((section) => (
        <section
          key={section.id}
          className="customerEditorSection"
          data-selected={selectedSectionId === section.id}
        >
          <button
            type="button"
            className="btn btnGhost customerEditorSelect"
            aria-pressed={selectedSectionId === section.id}
            onClick={() => selectSection(section.id)}
          >
            Edit {section.type} section
          </button>
          {section.type === "hero" && (
            <>
              <h2>{section.content.headline}</h2>
              <p>{section.content.subheadline}</p>
            </>
          )}

          {section.type === "text" && <p>{section.content.body}</p>}

          {section.type === "services" && (
            <ul>
              {(section.content.items || []).map((i, idx) => (
                <li key={idx}>{i}</li>
              ))}
            </ul>
          )}

          {section.type === "cta" && (
            <button>{section.content.ctaText}</button>
          )}
        </section>
      ))}
    </div>
  );
}
