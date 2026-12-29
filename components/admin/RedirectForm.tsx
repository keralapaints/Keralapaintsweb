"use client";

import { useActionState } from "react";
import { saveRedirect, type SeoFormState } from "@/app/admin/(panel)/seo/actions";

/** Adds a redirect. `from` is filled in when it comes from the 404 log. */
export function RedirectForm({ from }: { from: string }) {
  const [state, action, pending] = useActionState<SeoFormState, FormData>(saveRedirect, {});
  const error = (key: string) => state.errors?.[key] && <p className="ad-field-error">{state.errors[key]}</p>;
  return <form action={action} className="ad-form" noValidate>
    {state.message && <p className="ad-notice ad-notice--warn" role="alert">{state.message}</p>}
    {state.ok && <p className="ad-notice" role="status">{state.ok}</p>}
    <div className="ad-grid ad-grid--3">
      <label className="ad-field"><span>Old address</span><input name="from" defaultValue={state.values?.from ?? (state.ok ? "" : from)} placeholder="/old-page" aria-invalid={Boolean(state.errors?.from)} />{error("from")}</label>
      <label className="ad-field"><span>New address</span><input name="to" defaultValue={state.values?.to} placeholder="/products/wall-primers" aria-invalid={Boolean(state.errors?.to)} />{error("to")}</label>
      <label className="ad-field"><span>Type</span><select key={state.values?.type} name="type" defaultValue={state.values?.type ?? "301"}><option value="301">301 – moved for good</option><option value="302">302 – temporary</option></select></label>
    </div>
    <div className="ad-actions-row">
      <button className="ad-button ad-button--primary" type="submit" disabled={pending}>{pending ? "Saving…" : "Add redirect"}</button>
      <small>To move a whole folder, end both with /*, e.g. /shop/* to /products/*.</small>
    </div>
  </form>;
}