// Copies new long-form YouTube uploads into Sanity as `video` docs with estado "auto".
// Only creates (createIfNotExists). It never edits or removes what Mauricio wrote.
// No dependencies, so the GitHub workflow runs it with plain Node 22 and no npm ci.
//
// Usage:
//   node --experimental-strip-types studio/scripts/sync-videos.ts --dry
//   SANITY_WRITE_TOKEN=... node --experimental-strip-types studio/scripts/sync-videos.ts
import { projectId, dataset } from "../env.ts";
import { parseFeed } from "./rss.ts";

declare const process: { argv: string[]; env: Record<string, string | undefined>; exit(code: number): never };

// @mnadersch. To add the second channel, append its id here.
const CHANNELS = ["UCPY5xH8UoEEBYF_I086LnpA"];

// Same regex as lib/cms/map.ts (studio/ cannot import "@/"). Keep both in sync.
const YT = /(?:v=|youtu\.be\/|shorts\/|embed\/)([\w-]{11})/;
const BARE = /^[\w-]{11}$/;
const idOf = (s: string) => s.match(YT)?.[1] ?? (BARE.test(s) ? s : undefined);

const api = `https://${projectId}.api.sanity.io/v2025-02-19/data`;

const q = await fetch(`${api}/query/${dataset}?query=${encodeURIComponent('*[_type == "video"].youtube')}`);
if (!q.ok) {
  console.log(`Sanity query failed: HTTP ${q.status}`);
  process.exit(1);
}
const known = new Set(((await q.json()).result as (string | null)[]).map((s) => (s ? idOf(s) : undefined)));

const docs: Record<string, unknown>[] = [];
for (const ch of CHANNELS) {
  // UULF = the channel's long-form uploads playlist (no Shorts). Community-documented, so be tolerant.
  const res = await fetch(`https://www.youtube.com/feeds/videos.xml?playlist_id=UULF${ch.slice(2)}`);
  if (!res.ok) {
    console.log(`Feed ${ch}: HTTP ${res.status}, trying again next run.`);
    continue;
  }
  for (const e of parseFeed(await res.text())) {
    if (known.has(e.id)) continue;
    known.add(e.id);
    const head = await fetch(`https://i.ytimg.com/vi/${e.id}/maxresdefault.jpg`, { method: "HEAD" });
    docs.push({
      _id: `video-${e.id}`,
      _type: "video",
      youtube: `https://www.youtube.com/watch?v=${e.id}`,
      tituloYoutube: e.title,
      publicado: e.published,
      posterHD: head.status === 200,
      estado: "auto",
    });
  }
}

if (docs.length === 0) {
  console.log("nothing new");
  process.exit(0);
}

if (process.argv.includes("--dry")) {
  for (const d of docs) console.log(`would create ${d._id}  ${d.tituloYoutube}`);
  process.exit(0);
}

const token = process.env.SANITY_WRITE_TOKEN;
if (!token) {
  console.error("Missing SANITY_WRITE_TOKEN. Pass it in the environment, never in a file.");
  process.exit(1);
}

const res = await fetch(`${api}/mutate/${dataset}`, {
  method: "POST",
  headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
  body: JSON.stringify({ mutations: docs.map((d) => ({ createIfNotExists: d })) }),
});
if (!res.ok) {
  console.error(`HTTP ${res.status} ${(await res.text()).slice(0, 500)}`);
  process.exit(1);
}
console.log(`created ${docs.length}: ${docs.map((d) => d._id).join(", ")}`);
