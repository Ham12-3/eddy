"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/**
 * Asks the server for this page again every few seconds, for a page that says Eddy is still
 * starting. The page then changes to the real one by itself, in place: no timed reload of the
 * whole page (WCAG 2.2.1), no change of address and no lost focus. Without JavaScript the page's
 * own "Try again" link does the same. It stops when the page no longer shows it.
 */
export function RetryWhenReady({ everyMs = 4000 }: { everyMs?: number }) {
  const router = useRouter();
  useEffect(() => {
    const timer = window.setInterval(() => router.refresh(), everyMs);
    return () => window.clearInterval(timer);
  }, [router, everyMs]);
  return null;
}
