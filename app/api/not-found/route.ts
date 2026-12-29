import { cleanPath } from "@/lib/addresses";
import { connectDB, hasDatabase } from "@/lib/server/db";
import { NotFoundModel } from "@/lib/server/models/Seo";

/** The most addresses the log keeps, so a script opening random pages cannot fill the database. */
const MAX_LOGGED = 500;

/** Adds a missing address to the 404 log (sent by components/site/NotFoundBeacon from the "page not found" page). */
export async function POST(request: Request) {
  const done = new Response(null, { status: 204 });
  if (!hasDatabase() || request.headers.get("sec-fetch-site") !== "same-origin") return done;
  const body = await request.json().catch(() => null) as { path?: unknown; referrer?: unknown } | null;
  if (typeof body?.path !== "string" || !body.path.startsWith("/") || body.path.length > 300) return done;
  const path = cleanPath(body.path);
  if (path.startsWith("/admin")) return done;
  const referrer = typeof body.referrer === "string" ? body.referrer.slice(0, 300) : "";
  await connectDB();
  if (!await NotFoundModel.exists({ path }) && await NotFoundModel.estimatedDocumentCount() >= MAX_LOGGED) return done;
  await NotFoundModel.updateOne({ path }, { $inc: { hits: 1 }, ...(referrer ? { $set: { referrer } } : {}) }, { upsert: true });
  return done;
}