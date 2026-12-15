"use client";

import { useState } from "react";
import {
  createInitialSite,
  EditorSite,
  PageType,
} from "../../lib/editorState";
import Sidebar from "./Sidebar";
import Preview from "./Preview";

export default function EditorShell() {
  const [site, setSite] = useState<EditorSite>(createInitialSite);
  const [page, setPage] = useState<PageType>("home");
  const [selectedSectionId, setSelectedSectionId] = useState<string | null>(
    null
  );

  const currentPage = site.pages[page];
  const selectedSection =
    currentPage.sections.find((s) => s.id === selectedSectionId) || null;

  function updateSection(field: string, value: any) {
    setSite((prev) => ({
      ...prev,
      pages: {
        ...prev.pages,
        [page]: {
          ...prev.pages[page],
          sections: prev.pages[page].sections.map((s) =>
            s.id === selectedSectionId
              ? { ...s, content: { ...s.content, [field]: value } }
              : s
          ),
        },
      },
    }));
  }

  return (
    <div className="customerEditor">
      <Sidebar
        currentPage={page}
        setPage={setPage}
        selectedSection={selectedSection}
        updateSection={updateSection}
      />

      <section className="customerEditorCanvas" aria-label="Website preview">
        <Preview page={currentPage} selectedSectionId={selectedSectionId} selectSection={setSelectedSectionId} />
      </section>
    </div>
  );
}
