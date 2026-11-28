import { timingSafeEqual } from "node:crypto";
import { revalidateTag } from "next/cache";

/** Sanity webhook. Expires the "cms" tag so the next visit after a publish gets fresh data. */
export async function POST(req: Request) {
  const secret = process.env.SANITY_REVALIDATE_SECRET;
  const got = req.headers.get("x-revalidate-secret") ?? "";
  const ok = !!secret && got.length === secret.length && timingSafeEqual(Buffer.from(got), Buffer.from(secret));
  if (!ok) return Response.json({ ok: false }, { status: 401 });
  revalidateTag("cms", { expire: 0 });
  return Response.json({ ok: true });
}
