"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { savePageSeo, type SeoFormState } from "@/app/admin/(panel)/seo/actions";
import { DESCRIPTION_IDEAL, SCHEMA_TEMPLATES, TITLE_IDEAL, hasKeyword, type PageSeo } from "@/lib/admin/seo-form";

type SeoPageFormProps = {
  /** The page's own path, its address up to the last part, and that last part in the code. */
  path: string;
  folder: string;
  ownSlug: string;
  initial: PageSeo;
  /** The page's built-in words, used wherever a field is empty. */
  defaults: { title: string; description: string; image: string };
  isProduct: boolean;
};

/** How many characters a text has, turning gold near the ideal length and red past it. */
function Count({ text, ideal }: { text: string; ideal: number }) {
  return <small className="ad-counter" data-state={text.length > ideal ? "over" : text.length > ideal - 5 ? "near" : "ok"}>{text.length} / {ideal}</small>;
}

/** The SEO of one page: search result, address, visibility, sharing and structured data, with live previews. */
export function SeoPageForm({ path, folder, ownSlug, initial, defaults, isProduct }: SeoPageFormProps) {
  const [state, action, pending] = useActionState<SeoFormState, FormData>(savePageSeo, {});
  const [value, setValue] = useState(initial);
  const set = <K extends keyof PageSeo>(key: K, next: PageSeo[K]) => setValue((current) => ({ ...current, [key]: next }));
  const title = value.title || defaults.title;
  const description = value.description || defaults.description;
  const image = value.ogImage || defaults.image;
  const address = path === "/" ? "/" : folder + (value.slug || ownSlug);
  const keyword = value.focusKeyword.trim();

  const field = (key: "title" | "description" | "focusKeyword" | "secondaryKeywords" | "canonical" | "ogTitle" | "ogDescription" | "ogImage", label: string, options: { rows?: number; placeholder?: string; hint?: string; ideal?: number } = {}) => {
    const shared = { value: value[key], placeholder: options.placeholder, "aria-invalid": Boolean(state.errors?.[key]) };
    return <label className="ad-field">
      <span>{label}</span>
      {options.rows ? <textarea {...shared} rows={options.rows} onChange={(event) => set(key, event.target.value)} /> : <input {...shared} onChange={(event) => set(key, event.target.value)} />}
      {options.ideal && <Count text={value[key] || options.placeholder || ""} ideal={options.ideal} />}
      {options.hint && <small>{options.hint}</small>}
      {state.errors?.[key] && <p className="ad-field-error">{state.errors[key]}</p>}
    </label>;
  };

  return <form action={action} className="ad-form" noValidate>
    <input type="hidden" name="path" value={path} />
    <input type="hidden" name="payload" value={JSON.stringify(value)} />

    <section className="ad-panel ad-form">
      <h2>Search result</h2>
      <div className="ad-serp" aria-label="Search result preview">
        <span className="ad-serp-url">keralapaints.com{address === "/" ? "" : address.replace(/\//g, " › ")}</span>
        <span className="ad-serp-title">{title}</span>
        <span className="ad-serp-text">{description}</span>
      </div>
      {field("title", "SEO title", { placeholder: defaults.title, ideal: TITLE_IDEAL })}
      {field("description", "Meta description", { rows: 3, placeholder: defaults.description, ideal: DESCRIPTION_IDEAL, hint: isProduct ? "Saved with the product, so the product form shows the same words." : "Leave a field empty to use the page’s own words, shown in grey." })}
    </section>

    <section className="ad-panel ad-form">
      <h2>Keywords</h2>
      <div className="ad-grid">
        {field("focusKeyword", "Focus keyword", { placeholder: "e.g. exterior emulsion paint", hint: "The one search this page should be found for." })}
        {field("secondaryKeywords", "Secondary keywords (one per line)", { rows: 4 })}
      </div>
      {keyword && <ul className="ad-checks">
        {([["SEO title", title], ["Meta description", description], ["Page address", address.replace(/[-/]/g, " ")]] as const).map(([name, text]) => {
          const found = hasKeyword(text, keyword);
          return <li key={name} data-ok={found}>{name}: {found ? "has the focus keyword" : "add the focus keyword"}</li>;
        })}
      </ul>}
    </section>

    <section className="ad-panel ad-form">
      <h2>Address and Google</h2>
      <div className="ad-grid">
        <label className="ad-field">
          <span>Page address</span>
          <div className="ad-prefix"><em>{path === "/" ? "/" : folder}</em><input value={path === "/" ? "" : value.slug} placeholder={ownSlug} disabled={path === "/"} aria-invalid={Boolean(state.errors?.slug)} onChange={(event) => set("slug", event.target.value.toLowerCase().replace(/[^a-z0-9-]+/g, "-"))} /></div>
          <small>{path === "/" ? "The home page’s address can’t change." : "The old address redirects here (301), so links and rankings carry over."}</small>
          {state.errors?.slug && <p className="ad-field-error">{state.errors.slug}</p>}
        </label>
        <label className="ad-field">
          <span>Google (meta robots)</span>
          <select value={value.robots} onChange={(event) => set("robots", event.target.value as PageSeo["robots"])}>
            <option value="">{path === "/" ? "Automatic – shown" : "Automatic – follow the site switch"}</option>
            <option value="index">Show in Google (index)</option>
            <option value="noindex">Hide from Google (noindex)</option>
          </select>
        </label>
      </div>
      {field("canonical", "Canonical address (optional)", { placeholder: `https://keralapaints.com${address}`, hint: "Only when this page repeats another one: the address Google should list instead." })}
    </section>

    <section className="ad-panel ad-form">
      <h2>Sharing (Facebook, WhatsApp, X)</h2>
      <div className="ad-grid">
        <div className="ad-form">
          {field("ogTitle", "Share title", { placeholder: title })}
          {field("ogDescription", "Share text", { rows: 3, placeholder: description })}
          {field("ogImage", "Share image", { placeholder: defaults.image, hint: "An address on this site or a full https:// address." })}
          <label className="ad-field">
            <span>X (Twitter) card</span>
            <select value={value.twitterCard} onChange={(event) => set("twitterCard", event.target.value as PageSeo["twitterCard"])}>
              <option value="summary_large_image">Large image</option>
              <option value="summary">Small image</option>
            </select>
          </label>
        </div>
        <div className="ad-share" data-card={value.twitterCard} aria-label="Shared link preview">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {image && <img src={image} alt="" />}
          <p><small>keralapaints.com</small><strong>{value.ogTitle || title}</strong><span>{value.ogDescription || description}</span></p>
        </div>
      </div>
    </section>

    <section className="ad-panel ad-form">
      <h2>Structured data (schema)</h2>
      <label className="ad-check ad-check--flush"><input type="checkbox" checked={value.autoSchema} onChange={(event) => set("autoSchema", event.target.checked)} /><span>Use this page’s automatic structured data</span></label>
      <label className="ad-field">
        <span>Extra structured data (JSON-LD, optional)</span>
        <textarea className="ad-code" rows={value.schema ? 14 : 4} spellCheck={false} value={value.schema} onChange={(event) => set("schema", event.target.value)} aria-invalid={Boolean(state.errors?.schema)} />
        {state.errors?.schema && <p className="ad-field-error">{state.errors.schema}</p>}
      </label>
      <div className="ad-chips">{Object.entries(SCHEMA_TEMPLATES).map(([name, template]) => <button key={name} type="button" onClick={() => set("schema", JSON.stringify(template, null, 2))}>Start with {name}</button>)}</div>
    </section>

    <div className="ad-savebar">
      <p role="status" className={state.message ? "ad-error" : undefined}>{state.message ?? state.ok ?? ""}</p>
      <div className="ad-actions-row">
        <Link className="ad-button" href="/admin/seo/pages/">Back to pages</Link>
        <button className="ad-button ad-button--primary" type="submit" disabled={pending}>{pending ? "Saving…" : "Save changes"}</button>
      </div>
    </div>
  </form>;
}