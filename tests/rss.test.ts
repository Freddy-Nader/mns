import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { parseFeed } from "../studio/scripts/rss.ts";

const xml = readFileSync(new URL("./fixtures/youtube-feed.xml", import.meta.url), "utf8");

test("parses every entry with an 11 char id", () => {
  const e = parseFeed(xml);
  assert.equal(e.length, 3);
  for (const x of e) assert.match(x.id, /^[\w-]{11}$/);
});

test("decodes XML entities in titles", () => {
  const e = parseFeed(xml);
  assert.equal(e[0].title, 'BOGHOS GEALIAN "Danse". MAURICIO NÁDER piano');
  assert.ok(e[2].title.includes("NADER & friends"));
});

test("keeps published as ISO", () => {
  assert.equal(parseFeed(xml)[0].published, "2021-06-10T00:39:40+00:00");
});

test("empty input gives no entries", () => {
  assert.deepEqual(parseFeed(""), []);
});
