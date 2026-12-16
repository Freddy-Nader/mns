// Sends the drafts to Mauricio's self-hosted Postiz (docs/social/postiz.md).
// Always as type "draft": Postiz never publishes them until he does.
import type { Drafts, Network } from "./drafts";

/** A connected account, as GET /public/v1/integrations returns it. */
export type Channel = { id: string; identifier: string; disabled?: boolean };

const NETWORK: Record<string, Network> = {
  facebook: "facebook",
  instagram: "instagram",
  "instagram-standalone": "instagram",
  linkedin: "linkedin",
  "linkedin-page": "linkedin",
  x: "x",
  youtube: "youtube",
};

// Postiz checks each network's settings even on drafts. These are the required ones.
function settings(identifier: string, d: Drafts): Record<string, unknown> {
  if (identifier === "x") return { who_can_reply_post: "everyone" };
  if (identifier.startsWith("instagram")) return { post_type: "post" };
  if (identifier === "youtube") return { title: d.youtubeTitle, type: "unlisted" };
  return {};
}

const escape = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Postiz stores posts as HTML, one paragraph per line. */
export const toHtml = (text: string) => text.split("\n").map((line) => `<p>${escape(line)}</p>`).join("");

/** The POST /public/v1/posts body: one draft per connected channel we have text for. */
export function postBody(channels: Channel[], d: Drafts, now = new Date()) {
  const posts = channels
    .filter((c) => !c.disabled && NETWORK[c.identifier])
    .map((c) => ({
      integration: { id: c.id },
      value: [{ content: toHtml(d.text[NETWORK[c.identifier]]), image: [] }],
      settings: settings(c.identifier, d),
    }));
  return { type: "draft" as const, shortLink: false, date: now.toISOString(), tags: [], posts };
}

/** Creates the drafts and returns how many channels got one. */
export async function sendDrafts(api: string, key: string, d: Drafts): Promise<number> {
  const headers = { Authorization: key, "Content-Type": "application/json" };
  const res = await fetch(`${api}/public/v1/integrations`, { headers });
  if (!res.ok) throw new Error(`Postiz integrations: ${res.status}`);
  const body = postBody((await res.json()) as Channel[], d);
  if (body.posts.length === 0) return 0;
  const post = await fetch(`${api}/public/v1/posts`, { method: "POST", headers, body: JSON.stringify(body) });
  if (!post.ok) throw new Error(`Postiz posts: ${post.status} ${await post.text()}`);
  return body.posts.length;
}
