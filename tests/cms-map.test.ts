import assert from "node:assert/strict";
import { test } from "node:test";
import { showcase, TONOS, toContent, txt, txtOrString, youtubeId, type CmsData, type RawFecha } from "../lib/cms/map.ts";

const ID = "xpMmE591y80";

const base = (over: Partial<CmsData> = {}): CmsData => ({
  fechas: [],
  programas: [],
  partituras: [],
  videos: [],
  citas: [],
  ajustes: { programaDestacado: "a", videosRecientes: 0, videosEnCanal: 1, partiturasEnTienda: 2, precioMinimoTienda: 3 },
  ...over,
});

const fecha = (over: Partial<RawFecha> = {}): RawFecha => ({
  _id: "fecha-x",
  dia: "2026-10-01",
  tipo: "recital",
  titulo: "T",
  recinto: { pais: "MX" },
  acceso: { tipo: "por-confirmar" },
  ...over,
});

test("txtOrString keeps a proper noun as a string", () => {
  assert.equal(txtOrString("Masterclass"), "Masterclass");
  assert.equal(txtOrString("Masterclass", ""), "Masterclass");
  assert.deepEqual(txtOrString("Curso", "Course"), { es: "Curso", en: "Course" });
});

test("txt falls back to Spanish", () => {
  assert.deepEqual(txt("Hola"), { es: "Hola", en: "Hola" });
  assert.deepEqual(txt("Hola", "Hello"), { es: "Hola", en: "Hello" });
});

test("youtubeId reads links and bare ids", () => {
  for (const s of [`https://www.youtube.com/watch?v=${ID}`, `https://youtu.be/${ID}`, `https://www.youtube.com/shorts/${ID}`, ID]) {
    assert.equal(youtubeId(s), ID);
  }
  assert.equal(youtubeId("hola"), undefined);
});

test("acceso entrada-libre drops url and price", () => {
  const [f] = toContent(base({ fechas: [fecha({ acceso: { tipo: "entrada-libre", url: "x", precioMXN: 5 } })] })).fechas;
  assert.deepEqual(f.acceso, { tipo: "entrada-libre" });
});

test("acceso boletos keeps url and price", () => {
  const [f] = toContent(base({ fechas: [fecha({ acceso: { tipo: "boletos", url: "https://t.example", precioMXN: 300 } })] })).fechas;
  assert.deepEqual(f.acceso, { tipo: "boletos", url: "https://t.example", precioMXN: 300 });
});

test("a fecha without dia throws and names its id", () => {
  assert.throws(() => toContent(base({ fechas: [fecha({ _id: "fecha-roto", dia: null })] })), /fecha-roto/);
  assert.throws(() => toContent(base({ fechas: [fecha({ _id: "fecha-raro", tipo: "otro" })] })), /fecha-raro/);
});

test("fecha drops MX and keeps other countries", () => {
  const c = toContent(base({ fechas: [fecha(), fecha({ recinto: { pais: "EC", ciudad: "Quito" } })] }));
  assert.equal(c.fechas[0].recinto.pais, undefined);
  assert.equal(c.fechas[1].recinto.pais, "EC");
});

test("showcase: fijados first, then the newest autos, never oculto", () => {
  const v = (id: string, estado: string, publicado?: string) => ({ id, estado, publicado });
  const list = [v("f1", "fijado"), v("a1", "auto", "2026-01-01"), v("o", "oculto", "2026-12-01"), v("f2", "fijado"), v("a2", "auto", "2026-03-01"), v("a3", "auto", "2026-02-01")];
  assert.deepEqual(showcase(list, 2).map((x) => x.id), ["f1", "f2", "a2", "a3"]);
  assert.deepEqual(showcase(list, 0).map((x) => x.id), ["f1", "f2"]);
});

test("video partitura is derived from the partitura that references it", () => {
  const c = toContent(
    base({
      videos: [
        { youtube: `https://youtu.be/${ID}`, obra: "Huapango", estado: "fijado" },
        { youtube: "https://youtu.be/AAAAAAAAAAA", obra: "Otro", estado: "fijado" },
      ],
      partituras: [{ slug: "huapango", obra: "Huapango", autor: "M", tipo: "arreglo", precioMXN: 1, url: "u", video: { youtube: `https://www.youtube.com/watch?v=${ID}` } }],
    }),
  );
  assert.equal(c.videos[0].partitura, "huapango");
  assert.equal(c.videos[1].partitura, undefined);
  assert.equal(c.partituras[0].video, ID);
});

test("video falls back to the YouTube title and empty note", () => {
  const [v] = toContent(base({ videos: [{ youtube: ID, tituloYoutube: "Titulo", estado: "fijado" }] })).videos;
  assert.deepEqual({ obra: v.obra, autor: v.autor, nota: v.nota }, { obra: "Titulo", autor: "", nota: { es: "", en: "" } });
});

test("citas takes the first three portada and uses textoCorto", () => {
  const cita = (n: number, portada: boolean, textoCorto?: string) => ({
    texto: `largo ${n}`, textoCorto, idioma: "es" as const, medio: `M${n}`, pais: { es: "México" }, portada,
  });
  const c = toContent(base({ citas: [cita(0, true, "corto 0"), cita(1, false), cita(2, true), cita(3, true), cita(4, true)] }));
  assert.deepEqual(c.citas.map((x) => x.texto), ["corto 0", "largo 2", "largo 3"]);
  assert.equal(c.citasBio.length, 5);
  assert.equal(c.citasBio[0].texto, "largo 0");
  assert.equal(c.citasBio[0].pais.en, "México");
});

test("programa tono follows the sequence and cycles", () => {
  const p = (n: number) => ({ slug: `p${n}`, nombre: `P${n}`, descripcion: { es: "d" }, formato: "recital" as const });
  const c = toContent(base({ programas: Array.from({ length: 10 }, (_, i) => p(i)) }));
  assert.deepEqual(c.programas.slice(0, 9).map((x) => x.tono), [...TONOS]);
  assert.equal(c.programas[9].tono, "ink");
  assert.deepEqual(c.programas[0].descripcion, { es: "d", en: "d" });
});

test("a missing ajustes document throws", () => {
  assert.throws(() => toContent(base({ ajustes: null })), /ajustes/);
});
