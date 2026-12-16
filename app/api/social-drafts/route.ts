import { timingSafeEqual } from "node:crypto";
import type { RawFecha } from "@/lib/cms/map";
import { siteUrl } from "@/lib/site-url";
import { buildDrafts } from "@/lib/social/drafts";
import { sendDrafts } from "@/lib/social/postiz";

/**
 * Sanity webhook, fired when a new date is published. Puts one draft per
 * network in Postiz. Nothing is posted: Mauricio reviews and posts there.
 */
export async function POST(req: Request) {
  const secret = process.env.SOCIAL_DRAFTS_SECRET;
  const got = req.headers.get("x-drafts-secret") ?? "";
  const ok = !!secret && got.length === secret.length && timingSafeEqual(Buffer.from(got), Buffer.from(secret));
  if (!ok) return Response.json({ ok: false }, { status: 401 });

  const api = process.env.POSTIZ_API_URL?.replace(/\/+$/, "");
  const key = process.env.POSTIZ_API_KEY;
  if (!api || !key) return Response.json({ ok: false, error: "Postiz is not configured" }, { status: 503 });

  const fecha = (await req.json()) as RawFecha;
  try {
    const channels = await sendDrafts(api, key, buildDrafts(fecha, siteUrl));
    return Response.json({ ok: true, channels });
  } catch (e) {
    return Response.json({ ok: false, error: String(e) }, { status: 502 });
  }
}
