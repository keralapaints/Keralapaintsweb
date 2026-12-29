import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

/** One record per name: "settings" (Global SEO settings) and "audit" (the last site check). */
const seoRecordSchema = new Schema({
  key: { type: String, required: true, unique: true },
  value: { type: Schema.Types.Mixed, default: {} },
}, { timestamps: true, minimize: false });

/** The SEO of one page, by the page's own path in the code ("/products/wall-primers"). */
const seoPageSchema = new Schema({
  path: { type: String, required: true, unique: true },
  seo: { type: Schema.Types.Mixed, default: {} },
}, { timestamps: true, minimize: false });

const redirectSchema = new Schema({
  /** The old address, cleaned (lib/addresses cleanPath). Ending in /* it covers everything under it. */
  from: { type: String, required: true, unique: true },
  to: { type: String, required: true },
  /** 301 when true, 302 when false. */
  permanent: { type: Boolean, default: true },
  hits: { type: Number, default: 0 },
}, { timestamps: true });

/** An address visitors opened that does not exist. */
const notFoundSchema = new Schema({
  path: { type: String, required: true, unique: true },
  hits: { type: Number, default: 0 },
  /** The page that linked to it, when the browser says so. */
  referrer: { type: String, default: "" },
}, { timestamps: true });

export type SeoRecordDoc = InferSchemaType<typeof seoRecordSchema>;
export type SeoPageDoc = InferSchemaType<typeof seoPageSchema>;
export type RedirectDoc = InferSchemaType<typeof redirectSchema>;
export type NotFoundDoc = InferSchemaType<typeof notFoundSchema>;

export const SeoRecordModel: Model<SeoRecordDoc> = (models.SeoRecord as Model<SeoRecordDoc>) ?? model<SeoRecordDoc>("SeoRecord", seoRecordSchema);
export const SeoPageModel: Model<SeoPageDoc> = (models.SeoPage as Model<SeoPageDoc>) ?? model<SeoPageDoc>("SeoPage", seoPageSchema);
export const RedirectModel: Model<RedirectDoc> = (models.Redirect as Model<RedirectDoc>) ?? model<RedirectDoc>("Redirect", redirectSchema);
export const NotFoundModel: Model<NotFoundDoc> = (models.NotFound as Model<NotFoundDoc>) ?? model<NotFoundDoc>("NotFound", notFoundSchema);