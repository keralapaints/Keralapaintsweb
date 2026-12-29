"use client";

import { useActionState, useState } from "react";
import { saveSeoSettings, type SeoFormState } from "@/app/admin/(panel)/seo/actions";
import { SETTING_FORMS, type SeoSettings, type SettingGroup } from "@/lib/admin/seo-form";

/** One of the settings forms listed in lib/admin/seo-form SETTING_FORMS. */
export function SeoSettingsForm({ group, initial }: { group: SettingGroup; initial: SeoSettings }) {
  const [state, action, pending] = useActionState<SeoFormState, FormData>(saveSeoSettings, {});
  const keys = SETTING_FORMS[group].flatMap((form) => form.fields.map((field) => field.key));
  const [value, setValue] = useState<Partial<SeoSettings>>(() => Object.fromEntries(keys.map((key) => [key, initial[key]])));
  const set = (key: keyof SeoSettings, next: string | boolean) => setValue((current) => ({ ...current, [key]: next }));

  return <form action={action} className="ad-form" noValidate>
    <input type="hidden" name="group" value={group} />
    <input type="hidden" name="payload" value={JSON.stringify(value)} />
    {state.message && <p className="ad-notice ad-notice--warn" role="alert">{state.message}</p>}
    {state.ok && <p className="ad-notice" role="status">{state.ok}</p>}
    {SETTING_FORMS[group].map((form) => <section className="ad-panel ad-form" key={form.title}>
      <h2>{form.title}</h2>
      {form.intro && <p>{form.intro}</p>}
      {form.fields.map(({ key, label, hint, placeholder, rows, code }) => {
        const shared = { value: String(value[key] ?? ""), placeholder, "aria-invalid": Boolean(state.errors?.[key]) };
        if (key === "siteOpen") return <div key={key}>
          <label className="ad-check ad-check--flush"><input type="checkbox" checked={Boolean(value.siteOpen)} onChange={(event) => set(key, event.target.checked)} /><span>{label}</span></label>
          <p>{hint}</p>
        </div>;
        return <label className="ad-field" key={key}>
          <span>{label}</span>
          {rows
            ? <textarea {...shared} rows={rows} className={code ? "ad-code" : undefined} spellCheck={!code} onChange={(event) => set(key, event.target.value)} />
            : <input {...shared} onChange={(event) => set(key, event.target.value)} />}
          {hint && <small>{hint}</small>}
          {state.errors?.[key] && <p className="ad-field-error">{state.errors[key]}</p>}
        </label>;
      })}
    </section>)}
    <div className="ad-actions-row"><button className="ad-button ad-button--primary" type="submit" disabled={pending}>{pending ? "Saving…" : "Save"}</button></div>
  </form>;
}