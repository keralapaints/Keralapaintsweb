"use client";

import { useEffect } from "react";

/** Reports a missing address to the 404 log in /admin/seo/technical. */
export function NotFoundBeacon() {
  useEffect(() => {
    const body = JSON.stringify({ path: window.location.pathname, referrer: document.referrer });
    void fetch("/api/not-found", { method: "POST", body, keepalive: true }).catch(() => undefined);
  }, []);
  return null;
}