"use client";

import type { ReactNode } from "react";
import { useFormStatus } from "react-dom";

/** A form's button that shows it is working, with an optional question first. */
export function SubmitButton({ children, pending: busy, confirm, className = "ad-button" }: { children: ReactNode; pending?: string; confirm?: string; className?: string }) {
  const { pending } = useFormStatus();
  return <button className={className} type="submit" disabled={pending} onClick={(event) => { if (confirm && !window.confirm(confirm)) event.preventDefault(); }}>
    {pending ? busy ?? children : children}
  </button>;
}