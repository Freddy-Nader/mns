import assert from "node:assert/strict";
import { test } from "node:test";
import type { RawFecha } from "../lib/cms/map.ts";
import { buildDrafts, clock, longDate } from "../lib/social/drafts.ts";
import { postBody, toHtml } from "../lib/social/postiz.ts";

const SITE = "https://mauricionader.vercel.app";

const fecha = (over: Partial<RawFecha> = {}): RawFecha => ({
  _id: "fecha-x",
  dia: "2027-02-10",
  hora: "18:00",
  tipo: "recital",
  titulo: "Entre danzas",
  recinto: { nombre: "Sala Ponce, Palacio de Bellas Artes", ciudad: "Ciudad de México" },
  acceso: { tipo: "taquilla" },
  ...over,
});

test("dates and times read the way his posts write them", () => {
  assert.equal(longDate("2027-02-10", "es"), "Miércoles 10 de febrero");
  assert.equal(longDate("2027-02-10", "en"), "Wednesday, February 10");
  assert.equal(clock("18:00"), "6:00 pm");
  assert.equal(clock("00:30"), "12:30 am");
});

test("a date in Mexico gets Spanish drafts with the page link and his hashtags", () => {
  const d = buildDrafts(fecha(), SITE);
  assert.equal(d.lang, "es");
  assert.match(d.text.facebook, /🗓 Miércoles 10 de febrero\n⏰ 6:00 pm\n🗺 Sala Ponce, Palacio de Bellas Artes, Ciudad de México\n🎫 Boletos en taquilla/);
  assert.match(d.text.facebook, /Más fechas: https:\/\/mauricionader\.vercel\.app\/fechas/);
  assert.match(d.text.facebook, /#MauricioNaderPiano #PianistaMexicano #piano #CDMX/);
  assert.equal(d.text.linkedin.split("#").length - 1, 3);
});

test("a date abroad gets English drafts and the English page", () => {
  const d = buildDrafts(fecha({ tituloEn: "Between dances", recinto: { nombre: "Steinway Hall", ciudad: "New York", pais: "US" } }), SITE);
  assert.equal(d.lang, "en");
  assert.match(d.text.facebook, /^Between dances\n/);
  assert.match(d.text.facebook, /\/en\/fechas/);
  assert.match(d.text.facebook, /#MexicanPianist/);
});

test("Instagram has no links, because captions cannot open them", () => {
  const d = buildDrafts(fecha({ acceso: { tipo: "boletos", url: "https://boletos.example/x" } }), SITE);
  assert.doesNotMatch(d.text.instagram, /https?:\/\//);
  assert.match(d.text.instagram, /Boletos: enlace en la biografía/);
  assert.match(d.text.facebook, /Boletos: https:\/\/boletos\.example\/x/);
});

test("the X draft always fits in 280 characters", () => {
  const d = buildDrafts(fecha({ titulo: "Muy largo ".repeat(40) }), SITE);
  const len = d.text.x.replace(/https?:\/\/\S+/g, "x".repeat(23)).length;
  assert.ok(len <= 280, `X draft is ${len} characters`);
  assert.match(d.text.x, /https:\/\/mauricionader\.vercel\.app\/fechas/);
});

test("Postiz gets drafts only, one per known connected channel", () => {
  const d = buildDrafts(fecha(), SITE);
  const body = postBody(
    [
      { id: "1", identifier: "x" },
      { id: "2", identifier: "instagram-standalone" },
      { id: "3", identifier: "youtube" },
      { id: "4", identifier: "reddit" },
      { id: "5", identifier: "facebook", disabled: true },
    ],
    d,
    new Date("2026-12-11T00:00:00Z"),
  );
  assert.equal(body.type, "draft");
  assert.deepEqual(body.posts.map((p) => p.integration.id), ["1", "2", "3"]);
  assert.deepEqual(body.posts[0].settings, { who_can_reply_post: "everyone" });
  assert.deepEqual(body.posts[1].settings, { post_type: "post" });
  assert.deepEqual(body.posts[2].settings, { title: "Entre danzas. Mauricio Nader, piano", type: "unlisted" });
});

test("Postiz content is escaped HTML, one paragraph per line", () => {
  assert.equal(toHtml("a < b\n\nc"), "<p>a &lt; b</p><p></p><p>c</p>");
});
