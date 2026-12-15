"use client";

import { PageType, Section } from "../../lib/editorState";
import { getEditableFields } from "./sectionSchemas";

type Props = {
  currentPage: PageType;
  setPage: (p: PageType) => void;
  selectedSection: Section | null;
  updateSection: (field: string, value: any) => void;
};

export default function Sidebar({
  currentPage,
  setPage,
  selectedSection,
  updateSection,
}: Props) {
  return (
    <aside className="customerEditorSidebar">
      <h1 className="customerSectionTitle">Website editor</h1>
      <label className="fieldLabel" htmlFor="editor-page">Page</label>
      <select
        id="editor-page"
        className="select"
        value={currentPage}
        onChange={(event) => setPage(event.target.value as PageType)}
      >
        <option value="home">Home</option>
        <option value="about">About</option>
        <option value="services">Services</option>
        <option value="contact">Contact</option>
      </select>

      <h2 className="customerSectionTitle">Section settings</h2>

      {!selectedSection && <p className="customerMeta">Select a section in the preview to edit its content.</p>}

      {selectedSection &&
        getEditableFields(selectedSection).map((field) => (
          <div key={field} className="customerEditorField">
            {Array.isArray((selectedSection.content as any)[field]) ? (
              <fieldset>
                <legend className="fieldLabel">{field}</legend>
                {((selectedSection.content as any)[field] as string[]).map(
                (item: string, i: number) => (
                  <input
                    key={i}
                    aria-label={`${field} ${i + 1}`}
                    className="input"
                    value={item}
                    onChange={(e) => {
                      const updated = [
                        ...(selectedSection.content as any)[field],
                      ];
                      updated[i] = e.target.value;
                      updateSection(field, updated);
                    }}
                  />
                )
                )}
              </fieldset>
            ) : (
              <>
                <label className="fieldLabel" htmlFor={`editor-${field}`}>{field.replace(/([a-z])([A-Z])/g, "$1 $2")}</label>
                <textarea
                  id={`editor-${field}`}
                  className="textarea"
                  value={(selectedSection.content as any)[field] || ""}
                  onChange={(e) => updateSection(field, e.target.value)}
                />
              </>
            )}
          </div>
        ))}
    </aside>
  );
}
