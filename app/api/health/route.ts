/** A tiny address for uptime pings (cron-job.org): answers instantly, never cached, touches no database. */
export const dynamic = "force-dynamic";

/** GET /api/health → {"ok":true,...}. Pinging it every 10 minutes keeps the Render free instance awake. */
export function GET() {
  return Response.json({ ok: true, time: new Date().toISOString() }, { headers: { "Cache-Control": "no-store" } });
}