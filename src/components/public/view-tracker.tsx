"use client";

import { useEffect } from "react";
import { recordView } from "@/actions/views";

/** Counts one view per browser tab session. Renders nothing. */
export function ViewTracker({ slug }: { slug: string }) {
  useEffect(() => {
    const key = `viewed:${slug}`;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");
    } catch {
      // Storage unavailable: fall through and count the view
    }
    void recordView(slug);
  }, [slug]);

  return null;
}