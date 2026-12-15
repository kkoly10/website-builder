"use client";

import { useEffect, useRef } from "react";

const dirtyDrafts = new Set<symbol>();

export function useProtectLocaleDraft(draft: boolean | object, active = true) {
  const initialDraft = useRef(draft);
  const dirty = typeof draft === "boolean" ? draft : draft !== initialDraft.current;

  useEffect(() => {
    if (!dirty || !active) return;
    const registration = Symbol();
    dirtyDrafts.add(registration);
    return () => { dirtyDrafts.delete(registration); };
  }, [active, dirty]);
}

export function hasUnfinishedLocaleDraft() {
  return dirtyDrafts.size > 0;
}
